import { Group, type MeshStandardMaterial } from "three";
import { Shapes, type Resources } from "./solidBatch";

const graphite = 0x20262b,
  steel = 0x59636a,
  green = 0x526b5b,
  pale = 0xaaa395,
  amber = 0xe9a23b;
export function mountWeapon(
  id: string,
  socket: Group,
  paint: MeshStandardMaterial,
  resources: Resources,
) {
  const shape = new Shapes();
  const part = shape.part.bind(shape);
  let muzzleZ = 0.222,
    muzzleY = 0.023;
  switch (id) {
    case "rapid-carbine":
      part(0, -0.012, -0.2, 0.1, 0.106, 0.255, green, 0.71);
      part(0, 0.021, -0.006, 0.132, 0.106, 0.33, steel, 0.88);
      part(0, -0.061, -0.005, 0.096, 0.126, 0.13, graphite, 0.76);
      part(0, 0.021, 0.213, 0.061, 0.064, 0.21, graphite, 0.91);
      part(0, 0.021, 0.31, 0.077, 0.072, 0.052, steel);
      part(0, 0.079, -0.082, 0.042, 0.034, 0.104, pale);
      muzzleZ = 0.337;
      muzzleY = 0.021;
      break;
    case "scattergun":
      part(0, -0.019, -0.147, 0.126, 0.127, 0.2, graphite, 0.69);
      part(0, 0.002, -0.019, 0.216, 0.134, 0.244, steel, 0.84);
      part(0, -0.028, 0.117, 0.201, 0.098, 0.211, green);
      for (const x of [-0.068, 0.068])
        part(x, 0.039, 0.153, 0.12, 0.11, 0.286, steel, 0.86, 0.4);
      part(0, 0.039, 0.287, 0.26, 0.114, 0.036, graphite, 0.87, 0.35);
      part(0, 0.082, 0.153, 0.048, 0.022, 0.177, amber);
      muzzleZ = 0.306;
      muzzleY = 0.039;
      break;
    case "pulse-launcher":
      part(0, -0.024, -0.124, 0.147, 0.149, 0.225, graphite, 0.71);
      part(0, 0.015, 0.008, 0.205, 0.191, 0.264, steel);
      for (const s of [-1, 1]) {
        part(s * 0.114, 0.045, 0.119, 0.062, 0.142, 0.242, green, 0.72);
        part(s * 0.078, 0.07, 0.227, 0.058, 0.113, 0.165, steel, 0.74);
      }
      part(0, 0.032, 0.234, 0.11, 0.103, 0.195, 0x80c8d9, 0.71, 0.41);
      part(0, 0.114, -0.01, 0.065, 0.029, 0.12, pale);
      muzzleZ = 0.333;
      muzzleY = 0.032;
      break;
    default:
      part(0, -0.038, -0.118, 0.102, 0.124, 0.15, graphite, 0.72);
      part(0, 0.014, 0.026, 0.142, 0.118, 0.354, steel, 0.88);
      part(0, 0.023, 0.195, 0.097, 0.076, 0.056, graphite, 0.88, 0.43);
      part(0, 0.083, -0.051, 0.044, 0.02, 0.093, amber);
  }
  const mesh = shape.mount(socket, paint, resources);
  mesh.name = id;
  const muzzle = new Group(),
    reload = new Group();
  muzzle.name = "muzzle-anchor";
  reload.name = "reload-anchor";
  muzzle.position.set(0, muzzleY, muzzleZ);
  reload.position.set(0, -0.055, -0.036);
  socket.add(muzzle, reload);
  return { muzzle, recoil: socket, reload, mesh };
}
