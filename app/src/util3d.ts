/** Konversi dan orientasi bersama untuk komponen 3D baru (kamera, feed). */
import * as THREE from 'three';
import type { Titik3D } from '@sigap/shared';

/** Titik3D denah [x,y,z] -> posisi Three.js [x, z(tinggi), y]. */
export function keThree(p: Titik3D): [number, number, number] {
  return [p[0], p[2], p[1]];
}

/**
 * Arah hadap dalam derajat denah (dari +x ke +y) + tilt vertikal opsional
 * (positif = menunduk) -> vektor arah Three.js ternormalisasi.
 */
export function arahKeVektor(arahDerajat: number, tiltDerajat = 0): THREE.Vector3 {
  const a = (arahDerajat * Math.PI) / 180;
  const t = (tiltDerajat * Math.PI) / 180;
  return new THREE.Vector3(
    Math.cos(a) * Math.cos(t),
    -Math.sin(t),
    Math.sin(a) * Math.cos(t),
  ).normalize();
}

/** Quaternion yang memutar +Y lokal ke arah dunia yang diberikan. */
export function quatKeArah(arah: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah);
}

/** Quaternion yang memutar +Z lokal (arah hadap lensa) ke arah dunia yang diberikan. */
export function quatKeArahZ(arah: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), arah);
}

/**
 * Quaternion yang memutar kerucut FOV Three.js:
 * ConeGeometry Three.js memiliki puncak (apex) di +Y dan alas melingkar di -Y.
 * Agar puncak berada di kamera dan melebar ke arah pandang, sumbu (0, -1, 0)
 * diarahkan ke vektor arah pandang.
 */
export function quatKerucut(arah: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), arah);
}
