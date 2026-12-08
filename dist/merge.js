import { T } from './model.js';

// Bake every static mesh of a group into one mesh per material: a few draw calls instead of thousands.
export function mergeStatic(root, keep = new Set()) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const meshes = [];
  root.traverse(object => { if (object.isMesh && !keep.has(object) && !Array.isArray(object.material) && object.geometry?.index) meshes.push(object); });
  for (const mesh of meshes) {
    if (!buckets.has(mesh.material)) buckets.set(mesh.material,[]);
    buckets.get(mesh.material).push(mesh);
  }
  const matrix = new T.Matrix4(), normalMatrix = new T.Matrix3(), point = new T.Vector3();
  for (const [material,list] of buckets) {
    let vertices = 0, indices = 0, uv = true;
    for (const {geometry} of list) { vertices += geometry.attributes.position.count; indices += geometry.index.count; uv &&= Boolean(geometry.attributes.uv); }
    const positions = new Float32Array(vertices*3), normals = new Float32Array(vertices*3), uvs = uv ? new Float32Array(vertices*2) : null;
    const index = new Uint32Array(indices);
    let vertex = 0, offset = 0;
    for (const mesh of list) {
      const {geometry} = mesh;
      const source = geometry.attributes;
      matrix.multiplyMatrices(inverse,mesh.matrixWorld);
      normalMatrix.getNormalMatrix(matrix);
      for (let i = 0; i < source.position.count; i++) {
        point.fromBufferAttribute(source.position,i).applyMatrix4(matrix);
        positions.set([point.x,point.y,point.z],(vertex+i)*3);
        point.fromBufferAttribute(source.normal,i).applyMatrix3(normalMatrix).normalize();
        normals.set([point.x,point.y,point.z],(vertex+i)*3);
        if (uv) uvs.set([source.uv.getX(i),source.uv.getY(i)],(vertex+i)*2);
      }
      for (let i = 0; i < geometry.index.count; i++) index[offset+i] = geometry.index.getX(i)+vertex;
      vertex += source.position.count;
      offset += geometry.index.count;
      mesh.removeFromParent();
    }
    const merged = new T.BufferGeometry();
    merged.setAttribute('position',new T.BufferAttribute(positions,3));
    merged.setAttribute('normal',new T.BufferAttribute(normals,3));
    if (uv) merged.setAttribute('uv',new T.BufferAttribute(uvs,2));
    merged.setIndex(new T.BufferAttribute(index,1));
    const mesh = new T.Mesh(merged,material);
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
  }
}
