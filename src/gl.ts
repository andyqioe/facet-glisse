/** Thin layer above WebGL2: shaders, textures and render targets. */

export type Gl = WebGL2RenderingContext;

export type Target = { frame: WebGLFramebuffer; texture: WebGLTexture; width: number; height: number };

const ERROR_LINE = /ERROR: \d+:(\d+)/;

export class Shader {
  private readonly _places = new Map<string, WebGLUniformLocation | null>();
  private readonly _program: WebGLProgram;
  private readonly _gl: Gl;

  constructor(gl: Gl, vertex: string, fragment: string) {
    this._gl = gl;
    this._program = _link_program(gl, vertex, fragment);
  }

  use(): void {
    this._gl.useProgram(this._program);
  }

  find_attribute(name: string): number {
    return this._gl.getAttribLocation(this._program, name);
  }

  /** Sets a float, a vec2, a vec3 or a vec4. */
  set(name: string, ...values: number[]): void {
    const setters = [this._gl.uniform1fv, this._gl.uniform2fv, this._gl.uniform3fv, this._gl.uniform4fv];
    setters[values.length - 1].call(this._gl, this._find_place(name), values);
  }

  set_count(name: string, count: number): void {
    this._gl.uniform1i(this._find_place(name), count);
  }

  set_rows(name: string, rows: Float32Array, row_size: 3 | 4): void {
    const setter = row_size === 3 ? this._gl.uniform3fv : this._gl.uniform4fv;
    setter.call(this._gl, this._find_place(name), rows);
  }

  set_texture(name: string, unit: number, texture: WebGLTexture): void {
    this._gl.activeTexture(this._gl.TEXTURE0 + unit);
    this._gl.bindTexture(this._gl.TEXTURE_2D, texture);
    this._gl.uniform1i(this._find_place(name), unit);
  }

  private _find_place(name: string): WebGLUniformLocation | null {
    const known = this._places.get(name);
    if (known !== undefined) return known;
    const place = this._gl.getUniformLocation(this._program, name);
    this._places.set(name, place);
    return place;
  }
}

/** Makes a texture that the GPU can draw into. `max_levels` above 1 adds smaller copies for blur. */
export function create_target(gl: Gl, width: number, height: number, format: GLenum, max_levels = 1): Target {
  const texture = gl.createTexture();
  const frame = gl.createFramebuffer();
  /** The smallest copy has one px. There cannot be more copies than that. */
  const levels = Math.min(max_levels, Math.floor(Math.log2(Math.max(width, height))) + 1);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { frame, texture, width, height };
}

export function delete_target(gl: Gl, target: Target): void {
  gl.deleteFramebuffer(target.frame);
  gl.deleteTexture(target.texture);
}

/** Fills the smaller copies of a target from its full picture. */
export function fill_levels(gl: Gl, target: Target): void {
  gl.bindTexture(gl.TEXTURE_2D, target.texture);
  gl.generateMipmap(gl.TEXTURE_2D);
}

export function draw_into(gl: Gl, target: Target): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
  gl.viewport(0, 0, target.width, target.height);
}

function _link_program(gl: Gl, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  gl.attachShader(program, _compile_stage(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, _compile_stage(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  throw new Error(`Facet: the shader does not link. ${gl.getProgramInfoLog(program)}`);
}

function _compile_stage(gl: Gl, stage: GLenum, source: string): WebGLShader {
  const shader = gl.createShader(stage) as WebGLShader;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  const report = gl.getShaderInfoLog(shader) ?? "";
  const line = Number(ERROR_LINE.exec(report)?.[1] ?? 1);
  throw new Error(`Facet: the shader does not compile. ${report} near: ${source.split("\n")[line - 1]}`);
}
