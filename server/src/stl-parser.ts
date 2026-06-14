export interface STLParseResult {
  volume_cm3: number;
  surface_area_cm2: number;
  bounding_box: {
    x: number; // mm
    y: number; // mm
    z: number; // mm
  };
  triangle_count: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function crossProduct(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dotProduct(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function vecLength(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

function subtract(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Signed volume of tetrahedron from origin to triangle (for divergence theorem volume calculation)
 */
function signedTetrahedronVolume(v1: Vec3, v2: Vec3, v3: Vec3): number {
  return dotProduct(v1, crossProduct(v2, v3)) / 6.0;
}

/**
 * Area of triangle defined by 3 vertices
 */
function triangleArea(v1: Vec3, v2: Vec3, v3: Vec3): number {
  const edge1 = subtract(v2, v1);
  const edge2 = subtract(v3, v1);
  const cross = crossProduct(edge1, edge2);
  return vecLength(cross) / 2.0;
}

function isAsciiSTL(buffer: Buffer): boolean {
  // Check if file starts with "solid" keyword
  const header = buffer.slice(0, 256).toString('ascii', 0, Math.min(256, buffer.length));
  if (!header.trimStart().startsWith('solid')) {
    return false;
  }

  // Binary STL files can also start with "solid" in their 80-byte header
  // Distinguish by checking if the file contains "facet normal" text
  const preview = buffer.toString('ascii', 0, Math.min(1024, buffer.length));
  return preview.includes('facet normal') || preview.includes('facet\n') || preview.includes('facet ');
}

function parseBinarySTL(buffer: Buffer): STLParseResult {
  // Binary STL format:
  // 80 bytes: header
  // 4 bytes: triangle count (uint32 LE)
  // Per triangle (50 bytes):
  //   12 bytes: normal vector (3 x float32)
  //   12 bytes: vertex 1 (3 x float32)
  //   12 bytes: vertex 2 (3 x float32)
  //   12 bytes: vertex 3 (3 x float32)
  //   2 bytes: attribute byte count

  if (buffer.length < 84) {
    throw new Error('File too small to be a valid binary STL');
  }

  const triangleCount = buffer.readUInt32LE(80);
  const expectedSize = 84 + triangleCount * 50;

  if (buffer.length < expectedSize) {
    throw new Error(`STL file size mismatch: expected ${expectedSize} bytes for ${triangleCount} triangles, got ${buffer.length}`);
  }

  let totalVolume = 0;
  let totalSurfaceArea = 0;

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < triangleCount; i++) {
    const offset = 84 + i * 50;

    // Skip normal (offset, offset+4, offset+8)
    const v1: Vec3 = {
      x: buffer.readFloatLE(offset + 12),
      y: buffer.readFloatLE(offset + 16),
      z: buffer.readFloatLE(offset + 20),
    };
    const v2: Vec3 = {
      x: buffer.readFloatLE(offset + 24),
      y: buffer.readFloatLE(offset + 28),
      z: buffer.readFloatLE(offset + 32),
    };
    const v3: Vec3 = {
      x: buffer.readFloatLE(offset + 36),
      y: buffer.readFloatLE(offset + 40),
      z: buffer.readFloatLE(offset + 44),
    };

    totalVolume += signedTetrahedronVolume(v1, v2, v3);
    totalSurfaceArea += triangleArea(v1, v2, v3);

    // Update bounding box
    minX = Math.min(minX, v1.x, v2.x, v3.x);
    minY = Math.min(minY, v1.y, v2.y, v3.y);
    minZ = Math.min(minZ, v1.z, v2.z, v3.z);
    maxX = Math.max(maxX, v1.x, v2.x, v3.x);
    maxY = Math.max(maxY, v1.y, v2.y, v3.y);
    maxZ = Math.max(maxZ, v1.z, v2.z, v3.z);
  }

  // STL vertices are in mm, volume is in mm³, convert to cm³ (divide by 1000)
  // Surface area is in mm², convert to cm² (divide by 100)
  const volumeMM3 = Math.abs(totalVolume);
  const surfaceAreaMM2 = totalSurfaceArea;

  return {
    volume_cm3: volumeMM3 / 1000,
    surface_area_cm2: surfaceAreaMM2 / 100,
    bounding_box: {
      x: maxX - minX,
      y: maxY - minY,
      z: maxZ - minZ,
    },
    triangle_count: triangleCount,
  };
}

function parseAsciiSTL(buffer: Buffer): STLParseResult {
  const content = buffer.toString('utf8');

  const vertexRegex = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g;
  const facetRegex = /facet\s+normal\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)([\s\S]*?)endfacet/g;

  let totalVolume = 0;
  let totalSurfaceArea = 0;

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  let triangleCount = 0;
  let facetMatch: RegExpExecArray | null;

  while ((facetMatch = facetRegex.exec(content)) !== null) {
    const facetContent = facetMatch[0];
    const vertices: Vec3[] = [];

    let vertexMatch: RegExpExecArray | null;
    const localVertexRegex = /vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/g;

    while ((vertexMatch = localVertexRegex.exec(facetContent)) !== null) {
      vertices.push({
        x: parseFloat(vertexMatch[1]),
        y: parseFloat(vertexMatch[2]),
        z: parseFloat(vertexMatch[3]),
      });
    }

    if (vertices.length === 3) {
      const [v1, v2, v3] = vertices;

      totalVolume += signedTetrahedronVolume(v1, v2, v3);
      totalSurfaceArea += triangleArea(v1, v2, v3);

      minX = Math.min(minX, v1.x, v2.x, v3.x);
      minY = Math.min(minY, v1.y, v2.y, v3.y);
      minZ = Math.min(minZ, v1.z, v2.z, v3.z);
      maxX = Math.max(maxX, v1.x, v2.x, v3.x);
      maxY = Math.max(maxY, v1.y, v2.y, v3.y);
      maxZ = Math.max(maxZ, v1.z, v2.z, v3.z);

      triangleCount++;
    }
  }

  if (triangleCount === 0) {
    throw new Error('No valid triangles found in ASCII STL file');
  }

  const volumeMM3 = Math.abs(totalVolume);
  const surfaceAreaMM2 = totalSurfaceArea;

  return {
    volume_cm3: volumeMM3 / 1000,
    surface_area_cm2: surfaceAreaMM2 / 100,
    bounding_box: {
      x: maxX - minX,
      y: maxY - minY,
      z: maxZ - minZ,
    },
    triangle_count: triangleCount,
  };
}

export function parseSTL(buffer: Buffer): STLParseResult {
  if (isAsciiSTL(buffer)) {
    return parseAsciiSTL(buffer);
  } else {
    return parseBinarySTL(buffer);
  }
}

/**
 * Parse OBJ files (basic support)
 */
export function parseOBJ(buffer: Buffer): STLParseResult {
  const content = buffer.toString('utf8');
  const lines = content.split('\n');

  const vertices: Vec3[] = [];
  const faces: [number, number, number][] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith('v ')) {
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 4) {
        vertices.push({
          x: parseFloat(parts[1]),
          y: parseFloat(parts[2]),
          z: parseFloat(parts[3]),
        });
      }
    } else if (trimmed.startsWith('f ')) {
      const parts = trimmed.split(/\s+/).slice(1);
      // OBJ faces can be quads; triangulate
      const indices = parts.map(p => parseInt(p.split('/')[0]) - 1);

      for (let i = 1; i < indices.length - 1; i++) {
        faces.push([indices[0], indices[i], indices[i + 1]]);
      }
    }
  }

  if (faces.length === 0) {
    throw new Error('No valid faces found in OBJ file');
  }

  let totalVolume = 0;
  let totalSurfaceArea = 0;

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (const [i1, i2, i3] of faces) {
    if (i1 < 0 || i2 < 0 || i3 < 0 || i1 >= vertices.length || i2 >= vertices.length || i3 >= vertices.length) {
      continue;
    }

    const v1 = vertices[i1];
    const v2 = vertices[i2];
    const v3 = vertices[i3];

    totalVolume += signedTetrahedronVolume(v1, v2, v3);
    totalSurfaceArea += triangleArea(v1, v2, v3);

    minX = Math.min(minX, v1.x, v2.x, v3.x);
    minY = Math.min(minY, v1.y, v2.y, v3.y);
    minZ = Math.min(minZ, v1.z, v2.z, v3.z);
    maxX = Math.max(maxX, v1.x, v2.x, v3.x);
    maxY = Math.max(maxY, v1.y, v2.y, v3.y);
    maxZ = Math.max(maxZ, v1.z, v2.z, v3.z);
  }

  // OBJ files are typically in mm as well
  return {
    volume_cm3: Math.abs(totalVolume) / 1000,
    surface_area_cm2: totalSurfaceArea / 100,
    bounding_box: {
      x: maxX - minX,
      y: maxY - minY,
      z: maxZ - minZ,
    },
    triangle_count: faces.length,
  };
}

export function parseFile(buffer: Buffer, filename: string): STLParseResult {
  const ext = filename.toLowerCase().split('.').pop();

  switch (ext) {
    case 'stl':
      return parseSTL(buffer);
    case 'obj':
      return parseOBJ(buffer);
    default:
      // Try STL as fallback
      return parseSTL(buffer);
  }
}
