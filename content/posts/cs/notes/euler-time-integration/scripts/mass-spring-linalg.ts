export function collectFreeDofs(nodes: readonly { fixed: boolean }[]): {
  freeIndices: number[];
  dofMap: Int32Array;
} {
  const freeIndices: number[] = [];
  const dofMap = new Int32Array(nodes.length).fill(-1);
  for (let i = 0; i < nodes.length; i++) {
    if (!nodes[i].fixed) {
      dofMap[i] = freeIndices.length;
      freeIndices.push(i);
    }
  }
  return { freeIndices, dofMap };
}

export function addSymmetricBlock(
  M: Float64Array,
  dim: number,
  ia: number,
  ib: number,
  kxx: number,
  kxy: number,
  kyy: number,
) {
  const add = (row: number, col: number, sign: number) => {
    const r0 = row * 2;
    const c0 = col * 2;
    M[r0 * dim + c0] += sign * kxx;
    M[r0 * dim + c0 + 1] += sign * kxy;
    M[(r0 + 1) * dim + c0] += sign * kxy;
    M[(r0 + 1) * dim + c0 + 1] += sign * kyy;
  };
  if (ia >= 0) add(ia, ia, 1);
  if (ib >= 0) add(ib, ib, 1);
  if (ia >= 0 && ib >= 0) {
    add(ia, ib, -1);
    add(ib, ia, -1);
  }
}

/** Solve Ax = b in-place using Gaussian elimination with partial pivoting. */
export function solveLinearSystem(A: Float64Array, b: Float64Array, dim: number): Float64Array {
  const x = new Float64Array(b);
  for (let col = 0; col < dim; col++) {
    let pivotRow = col;
    let pivotVal = Math.abs(A[col * dim + col]);
    for (let r = col + 1; r < dim; r++) {
      const val = Math.abs(A[r * dim + col]);
      if (val > pivotVal) {
        pivotVal = val;
        pivotRow = r;
      }
    }
    if (pivotVal < 1e-12) continue;
    if (pivotRow !== col) {
      for (let c = col; c < dim; c++) {
        const tmp = A[col * dim + c];
        A[col * dim + c] = A[pivotRow * dim + c];
        A[pivotRow * dim + c] = tmp;
      }
      const tmpB = x[col];
      x[col] = x[pivotRow];
      x[pivotRow] = tmpB;
    }
    const diag = A[col * dim + col];
    for (let r = col + 1; r < dim; r++) {
      const factor = A[r * dim + col] / diag;
      if (Math.abs(factor) < 1e-15) continue;
      for (let c = col + 1; c < dim; c++) {
        A[r * dim + c] -= factor * A[col * dim + c];
      }
      x[r] -= factor * x[col];
    }
  }
  for (let r = dim - 1; r >= 0; r--) {
    let sum = x[r];
    for (let c = r + 1; c < dim; c++) {
      sum -= A[r * dim + c] * x[c];
    }
    const diag = A[r * dim + r];
    x[r] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}
