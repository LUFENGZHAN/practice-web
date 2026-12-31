<template>
	<div class="placeholder-page">
		<div class="toolbar">
			<div class="left">
				<div class="mode-group">
					<el-button
						v-for="item in modeOptions"
						:key="item.value"
						size="small"
						:type="transformMode === item.value ? 'primary' : 'default'"
						@click="setMode(item.value)"
					>
						{{ item.label }}
					</el-button>
				</div>
				<span class="tip">左键旋转 · 右键平移 · 滚轮缩放 · 单击选中物体 · 拖动坐标轴操作</span>
			</div>
			<div class="actions">
				<el-button type="primary" @click="saveScene">保存当前坐标</el-button>
				<el-button @click="reloadScene">重新加载已保存</el-button>
			</div>
		</div>
		<div id="box" ref="boxRef" class="panel"></div>
	</div>
</template>
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const MODEL_URL = 'https://z2586300277.github.io/three-editor/dist/files/resource/car.glb';
const STORAGE_KEY = 'scene-config:default';

type Vec3Tuple = [number, number, number];
type TransformMode = 'translate' | 'rotate' | 'scale';

const modeOptions: { label: string; value: TransformMode }[] = [
	{ label: '平移 (G)', value: 'translate' },
	{ label: '旋转 (R)', value: 'rotate' },
	{ label: '缩放 (T)', value: 'scale' },
];

interface ObjectTransform {
	name: string;
	position: Vec3Tuple;
	rotation: Vec3Tuple;
	scale: Vec3Tuple;
}

interface SceneSnapshot {
	version: 1;
	camera: { position: Vec3Tuple; target: Vec3Tuple };
	objects: ObjectTransform[];
}

/** 原生 three.js 场景编辑器：视角控制、选中移动、保存与还原坐标 */
class SceneEditorManager {
	private container!: HTMLDivElement;
	private scene!: THREE.Scene;
	private camera!: THREE.PerspectiveCamera;
	private renderer!: THREE.WebGLRenderer;
	private controls!: OrbitControls;
	private transformControls!: TransformControls;
	private resizeObserver!: ResizeObserver;

	private raycaster = new THREE.Raycaster();
	private pointer = new THREE.Vector2();
	private pointerDownPos = { x: 0, y: 0 };
	private pointerOnGizmo = false;
	// 可选中/保存的模型根节点
	private modelRoots: THREE.Object3D[] = [];
	private selected: THREE.Object3D | null = null;
	// 待应用到模型加载完成后的存档
	private snapshot: SceneSnapshot | null = null;
	// 模式切换回调（供页面同步按钮高亮）
	onModeChange: ((mode: TransformMode) => void) | null = null;

	/** 切换变换模式：平移/旋转/缩放 */
	setMode(mode: TransformMode) {
		if (!this.transformControls) return;
		this.transformControls.setMode(mode);
		this.onModeChange?.(mode);
	}

	mount(container: HTMLDivElement, saved: SceneSnapshot | null = null) {
		this.container = container;
		this.snapshot = saved;

		const width = container.clientWidth || 1;
		const height = container.clientHeight || 1;

		this.scene = new THREE.Scene();
		this.scene.background = new THREE.Color(0x0f0303);

		this.camera = new THREE.PerspectiveCamera(50, width / height, 0.01, 10000);
		this.camera.position.set(5, 5, 8);

		this.renderer = new THREE.WebGLRenderer({ antialias: true });
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.renderer.setSize(width, height);
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		container.appendChild(this.renderer.domElement);

		// 灯光与网格/坐标轴辅助
		this.scene.add(new THREE.AmbientLight(0xffffff, 1.2));
		const directionalLight = new THREE.DirectionalLight(0xffffff, 2.5);
		directionalLight.position.set(8, 12, 10);
		this.scene.add(directionalLight);
		this.scene.add(new THREE.GridHelper(50, 50, 0x555b6e, 0x2a2d38));
		this.scene.add(new THREE.AxesHelper(3));

		// 视角控制：左键旋转、右键平移、滚轮缩放
		this.controls = new OrbitControls(this.camera, this.renderer.domElement);
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.08;

		// 变换控制：选中物体后显示坐标轴，拖拽即移动
		this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
		this.scene.add(this.transformControls.getHelper());
		this.transformControls.addEventListener('dragging-changed', (event) => {
			this.controls.enabled = !event.value;
		});

		const canvas = this.renderer.domElement;
		canvas.addEventListener('pointerdown', this.handlePointerDown);
		canvas.addEventListener('pointerup', this.handlePointerUp);
		window.addEventListener('keydown', this.handleKeyDown);
		this.resizeObserver = new ResizeObserver(this.handleResize);
		this.resizeObserver.observe(container);

		// 已有存档时先还原视角，模型加载完成后再还原物体坐标
		if (saved) this.applySnapshot(saved);
		this.loadModel(MODEL_URL);

		this.renderer.setAnimationLoop(() => {
			this.controls.update();
			this.renderer.render(this.scene, this.camera);
		});
	}

	/** 导出当前场景快照：相机视角与各物体坐标 */
	exportSnapshot(): SceneSnapshot {
		return {
			version: 1,
			camera: {
				position: this.camera.position.toArray() as Vec3Tuple,
				target: this.controls.target.toArray() as Vec3Tuple,
			},
			objects: this.modelRoots.map((root) => ({
				name: root.name,
				position: root.position.toArray() as Vec3Tuple,
				rotation: [root.rotation.x, root.rotation.y, root.rotation.z],
				scale: root.scale.toArray() as Vec3Tuple,
			})),
		};
	}

	/** 按存档还原物体坐标与相机视角 */
	applySnapshot(snapshot: SceneSnapshot) {
		this.snapshot = snapshot;
		snapshot.objects.forEach((item, index) => {
			const root = this.modelRoots[index];
			if (!root) return;
			root.position.fromArray(item.position);
			root.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
			root.scale.fromArray(item.scale);
		});
		this.camera.position.fromArray(snapshot.camera.position);
		this.controls.target.fromArray(snapshot.camera.target);
		this.controls.update();
	}

	private loadModel(url: string) {
		const dracoLoader = new DRACOLoader();
		dracoLoader.setDecoderPath('/draco/');
		const loader = new GLTFLoader();
		loader.setDRACOLoader(dracoLoader);

		loader.load(
			url,
			(gltf) => {
				const root = gltf.scene;
				root.name = root.name || `model-${this.modelRoots.length}`;
				this.scene.add(root);
				this.modelRoots.push(root);

				if (this.snapshot && this.snapshot.objects.length > 0) this.applySnapshot(this.snapshot);
				else this.frameObject(root);
			},
			undefined,
			(error) => {
				console.error('模型加载失败：', error);
				ElMessage.error('模型加载失败，请检查模型地址或网络');
			}
		);
	}

	/** 相机自动对准物体包围球 */
	private frameObject(object: THREE.Object3D) {
		const box = new THREE.Box3().setFromObject(object);
		const sphere = box.getBoundingSphere(new THREE.Sphere());
		const { center } = sphere;
		const safeRadius = sphere.radius > 0 ? sphere.radius : 1;

		this.controls.target.copy(center);
		const distance = safeRadius * 2.5;
		this.camera.position.set(center.x + distance, center.y + distance * 0.6, center.z + distance);
		this.camera.near = Math.max(safeRadius / 100, 0.001);
		this.camera.far = safeRadius * 100;
		this.camera.updateProjectionMatrix();
		this.controls.update();
	}

	private handlePointerDown = (e: PointerEvent) => {
		this.pointerDownPos = { x: e.clientX, y: e.clientY };
		// 记录按下时是否落在坐标轴控制柄上
		this.pointerOnGizmo = this.transformControls.axis !== null || this.transformControls.dragging;
	};

	private handlePointerUp = (e: PointerEvent) => {
		if (e.button !== 0 || this.pointerOnGizmo || this.transformControls.dragging) return;
		const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
		if (moved > 4) return; // 拖动视角不触发选中
		this.pick(e);
	};

	private pick(e: PointerEvent) {
		const rect = this.renderer.domElement.getBoundingClientRect();
		this.pointer.set(
			((e.clientX - rect.left) / rect.width) * 2 - 1,
			-((e.clientY - rect.top) / rect.height) * 2 + 1
		);
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const hits = this.raycaster.intersectObjects(this.modelRoots, true);
		if (hits.length === 0) {
			this.select(null);
			return;
		}
		// 向上找到模型根节点，整体移动
		let target: THREE.Object3D | null = hits[0].object;
		while (target && !this.modelRoots.includes(target)) target = target.parent;
		this.select(target);
	}

	private select(object: THREE.Object3D | null) {
		this.selected = object;
		if (object) this.transformControls.attach(object);
		else this.transformControls.detach();
	}

	private handleKeyDown = (e: KeyboardEvent) => {
		const tag = (e.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA') return;
		if (e.key === 'Escape') {
			this.select(null);
			return;
		}
		const modeMap: Record<string, TransformMode> = { g: 'translate', r: 'rotate', t: 'scale' };
		const mode = modeMap[e.key.toLowerCase()];
		if (mode) this.setMode(mode);
	};

	private handleResize = () => {
		const width = this.container.clientWidth || 1;
		const height = this.container.clientHeight || 1;
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(width, height);
	};

	dispose() {
		this.renderer.setAnimationLoop(null);
		window.removeEventListener('keydown', this.handleKeyDown);
		this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
		this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
		this.resizeObserver.disconnect();

		this.select(null);
		this.transformControls.dispose();
		this.controls.dispose();

		// 释放几何体、材质与贴图
		this.scene.traverse((object) => {
			const mesh = object as THREE.Mesh;
			if (!mesh.isMesh) return;
			mesh.geometry.dispose();
			const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
			materials.forEach((material) => {
				Object.values(material).forEach((value) => {
					if (value instanceof THREE.Texture) value.dispose();
				});
				material.dispose();
			});
		});

		this.renderer.dispose();
		this.renderer.domElement.remove();
		this.modelRoots = [];
		this.selected = null;
		this.snapshot = null;
	}
}

const boxRef = ref<HTMLDivElement | null>(null);
const sceneManager = new SceneEditorManager();
const transformMode = ref<TransformMode>('translate');

// 按钮与键盘（G/R/T）共用同一个模式状态
sceneManager.onModeChange = (mode) => {
	transformMode.value = mode;
};

const setMode = (mode: TransformMode) => {
	sceneManager.setMode(mode);
};

const readSavedScene = (): SceneSnapshot | null => {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw) as SceneSnapshot;
		return data?.version === 1 ? data : null;
	} catch {
		return null;
	}
};

const saveScene = () => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(sceneManager.exportSnapshot()));
	ElMessage.success('已保存当前坐标');
};

const reloadScene = () => {
	const saved = readSavedScene();
	if (!saved) {
		ElMessage.warning('还没有保存过场景');
		return;
	}
	sceneManager.applySnapshot(saved);
	ElMessage.success('已重新加载保存的场景');
};

onMounted(() => {
	if (boxRef.value) sceneManager.mount(boxRef.value, readSavedScene());
});

onBeforeUnmount(() => {
	sceneManager.dispose();
});
</script>
<style lang="less" scoped>
.placeholder-page {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.toolbar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
}

.left {
	display: flex;
	align-items: center;
	gap: 12px;
}

.mode-group {
	display: flex;
	gap: 6px;
}

.tip {
	font-size: 13px;
	color: #8a90a2;
}

.panel {
	height: calc(100vh - var(--header-height) - 130px);
	background: #0f0303;
	border: 1px solid #eef1f6;
	border-radius: 16px;
	box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);
	overflow: hidden;

	:deep(canvas) {
		display: block;
	}
}

.empty-tip {
	color: #a3a9b8;
	text-align: center;
	font-size: 13px;
}
</style>
