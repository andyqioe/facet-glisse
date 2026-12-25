/** Draws one room on the GPU: the light, the wall, the plinth, the crystal, and then the screen colors. */

import { grow_box, is_empty, overlap_boxes } from "./box.ts";
import type { RoomColors } from "./colors.ts";
import { create_target, delete_target, draw_into, fill_levels, Shader } from "./gl.ts";
import type { Gl, Target } from "./gl.ts";
import { FLOATS_PER_VERTEX } from "./light_mesh.ts";
import type { LightMesh } from "./light_mesh.ts";
import { create_paint } from "./paint.ts";
import crystal_fragment from "./shaders/crystal.frag.glsl";
import crystal_vertex from "./shaders/crystal.vert.glsl";
import fill_vertex from "./shaders/fill.vert.glsl";
import light_fragment from "./shaders/light.frag.glsl";
import light_vertex from "./shaders/light.vert.glsl";
import output_fragment from "./shaders/output.frag.glsl";
import plinth_fragment from "./shaders/plinth.frag.glsl";
import plinth_vertex from "./shaders/plinth.vert.glsl";
import wall_fragment from "./shaders/wall.frag.glsl";
import type { Scene } from "./scene.ts";
import { COLOR_COUNT, split_white } from "./spectrum.ts";
import { GLASS_INDEX } from "./stand.ts";
import type { Size, Stand } from "./stand.ts";

export type Frame = {
  size: Size;
  /** Device px for each CSS px. */
  density: number;
  colors: RoomColors;
  scene: Scene;
  /** The plan of the scene for this size. */
  stand: Stand;
};

/** The pictures that the passes hand on. `light` has CSS px. The others have device px. */
type Targets = { light: Target; picture: Target; backdrop: Target };

type Field = { name: string; size: number };

/** Each of these lets the GPU draw into RGBA16F. Some phones have only the second one. */
const FLOAT_EXTENSIONS = ["EXT_color_buffer_float", "EXT_color_buffer_half_float"];
const EXPOSURE = 3.74;
/** The eye is near the crystal, so the colors there have less room to go apart than on the wall. */
const EYE_FIRE = 0.35;
const TOP_TEXELS = 768;
/** Each light map has smaller and smaller copies. The small ones make the soft glow. */
const GLOW_LEVELS = 7;
/** The crystal bends the view. Thus it needs the picture around it, not only the picture behind it. */
const COPY_MARGIN = 0.5;
/** Rooms of different sizes can move at the same time. The renderer keeps the targets for this number of sizes. */
const MAX_SIZES = 3;

const LIGHT_FIELDS: Field[] = [
  { name: "red_point", size: 2 },
  { name: "blue_point", size: 2 },
  { name: "shift", size: 2 },
  { name: "look", size: 3 },
];
const PLINTH_FIELDS: Field[] = [
  { name: "corner", size: 3 },
  { name: "place", size: 2 },
  { name: "tone", size: 3 },
];
const FLOATS_PER_CORNER = 8;

export class Renderer {
  private readonly _gl: Gl;
  private readonly _light: Shader;
  private readonly _wall: Shader;
  private readonly _plinth: Shader;
  private readonly _crystal: Shader;
  private readonly _output: Shader;
  private readonly _paint: WebGLTexture;
  private readonly _tints = split_white();
  private readonly _empty: WebGLVertexArrayObject;
  private readonly _light_array: WebGLVertexArrayObject;
  private readonly _plinth_array: WebGLVertexArrayObject;
  private readonly _vertices: WebGLBuffer;
  private readonly _indexes: WebGLBuffer;
  private readonly _corners: WebGLBuffer;
  private readonly _top_light: Target;
  private readonly _targets = new Map<string, Targets>();

  constructor(gl: Gl) {
    this._gl = gl;
    const has_float_targets = FLOAT_EXTENSIONS.some((name) => gl.getExtension(name) !== null);
    if (!has_float_targets) throw new Error("Facet: this GPU cannot draw into float textures.");
    this._light = new Shader(gl, light_vertex, light_fragment);
    this._wall = new Shader(gl, fill_vertex, wall_fragment);
    this._plinth = new Shader(gl, plinth_vertex, plinth_fragment);
    this._crystal = new Shader(gl, crystal_vertex, crystal_fragment);
    this._output = new Shader(gl, fill_vertex, output_fragment);
    this._paint = create_paint(gl);
    this._top_light = create_target(gl, TOP_TEXELS, TOP_TEXELS, gl.RGBA16F, GLOW_LEVELS);
    this._vertices = gl.createBuffer();
    this._indexes = gl.createBuffer();
    this._corners = gl.createBuffer();
    this._empty = gl.createVertexArray();
    this._light_array = this._link_fields(this._light, this._vertices, LIGHT_FIELDS, FLOATS_PER_VERTEX);
    this._plinth_array = this._link_fields(this._plinth, this._corners, PLINTH_FIELDS, FLOATS_PER_CORNER);
  }

  /** Draws into the canvas of the context. The picture starts at the lower left corner. */
  draw(frame: Frame): void {
    const { size, stand } = frame;
    const { light, picture, backdrop } = this._fit_targets(frame);
    this._draw_light(light, stand.wall_light, size);
    this._draw_light(this._top_light, stand.top_light, { width: stand.top_size, height: stand.top_size });
    this._draw_wall(picture, light, frame);
    this._draw_plinth(picture, frame);
    this._copy_picture(picture, backdrop, frame);
    this._draw_crystal(picture, backdrop, frame);
    this._draw_output(picture, frame);
  }

  // ---------- passes ----------

  /** Adds all patches of light. Each patch is drawn one time for each color sample. */
  private _draw_light(target: Target, mesh: LightMesh, size: Size): void {
    const gl = this._gl;
    draw_into(gl, target);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this._light.use();
    this._light.set("receiver_size", size.width, size.height);
    this._light.set_count("color_count", COLOR_COUNT);
    this._light.set_rows("tints", this._tints, 3);
    gl.bindVertexArray(this._light_array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._vertices);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._indexes);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indexes, gl.DYNAMIC_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.indexes.length, gl.UNSIGNED_INT, 0, COLOR_COUNT);
    gl.disable(gl.BLEND);
    fill_levels(gl, target);
  }

  private _draw_wall(picture: Target, light: Target, { size, colors, scene, stand }: Frame): void {
    draw_into(this._gl, picture);
    this._wall.use();
    this._wall.set("room_size", size.width, size.height);
    this._wall.set("wall_cool", ...colors.wall_cool);
    this._wall.set("wall_warm", ...colors.wall_warm);
    this._wall.set("wall_lit", ...colors.wall_lit);
    this._wall.set("sun", stand.sun.x, stand.sun.y, stand.sun.z);
    this._wall.set("exposure", EXPOSURE * scene.power);
    this._wall.set_texture("light_map", 0, light.texture);
    this._wall.set_texture("paint", 1, this._paint);
    this._fill_target();
  }

  private _draw_plinth(picture: Target, { size, colors, scene, stand }: Frame): void {
    const gl = this._gl;
    draw_into(gl, picture);
    this._plinth.use();
    this._plinth.set("eye", stand.eye.x, stand.eye.y, stand.eye.z);
    this._plinth.set("room_size", size.width, size.height);
    this._plinth.set("wall_lit", ...colors.wall_lit);
    this._plinth.set("exposure", EXPOSURE * scene.power);
    this._plinth.set_texture("top_light", 0, this._top_light.texture);
    gl.bindVertexArray(this._plinth_array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this._corners);
    gl.bufferData(gl.ARRAY_BUFFER, stand.corners, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, stand.corners.length / FLOATS_PER_CORNER);
  }

  private _draw_crystal(picture: Target, backdrop: Target, { size, density, scene, stand }: Frame): void {
    const gl = this._gl;
    const { center, eye, box, sun, planes } = stand;
    draw_into(gl, picture);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this._crystal.use();
    this._crystal.set("room_size", size.width, size.height);
    this._crystal.set("density", density);
    this._crystal.set("sun", sun.x, sun.y, sun.z);
    this._crystal.set("glass_index", GLASS_INDEX);
    this._crystal.set("fire", scene.fire * EYE_FIRE);
    this._crystal.set("power", scene.power);
    this._crystal.set("center", center.x, center.y, center.z);
    this._crystal.set("unit", stand.unit);
    this._crystal.set("eye", eye.x, eye.y, eye.z);
    this._crystal.set("box", box.left, box.top, box.right, box.bottom);
    this._crystal.set("shelf_level", stand.shelf_level);
    this._crystal.set_count("plane_count", planes.length / 4);
    this._crystal.set_rows("planes", planes, 4);
    this._crystal.set_texture("backdrop", 0, backdrop.texture);
    gl.bindVertexArray(this._empty);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
  }

  private _draw_output(picture: Target, { size }: Frame): void {
    const gl = this._gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, picture.width, picture.height);
    this._output.use();
    this._output.set("room_size", size.width, size.height);
    this._output.set_texture("picture", 0, picture.texture);
    this._fill_target();
  }

  private _fill_target(): void {
    this._gl.bindVertexArray(this._empty);
    this._gl.drawArrays(this._gl.TRIANGLES, 0, 3);
  }

  /** A shader cannot read the picture that it draws into. Thus the crystal looks at a copy. */
  private _copy_picture(picture: Target, backdrop: Target, { size, density, stand }: Frame): void {
    const gl = this._gl;
    const room = { left: 0, top: 0, right: size.width, bottom: size.height };
    const near = overlap_boxes(grow_box(stand.box, stand.unit * COPY_MARGIN), room);
    if (is_empty(near)) return;
    const left = Math.floor(near.left * density);
    const top = Math.floor(near.top * density);
    const right = Math.min(Math.ceil(near.right * density), picture.width);
    const bottom = Math.min(Math.ceil(near.bottom * density), picture.height);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, picture.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, backdrop.frame);
    gl.blitFramebuffer(left, top, right, bottom, left, top, right, bottom, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  // ---------- memory ----------

  private _fit_targets({ size, density }: Frame): Targets {
    const gl = this._gl;
    const width = Math.round(size.width * density);
    const height = Math.round(size.height * density);
    const key = `${width} ${height}`;
    const known = this._targets.get(key);
    /** The map keeps the order of use. The first one is the oldest. */
    this._targets.delete(key);
    if (!known) this._drop_oldest();
    const targets = known ?? {
      light: create_target(gl, Math.ceil(size.width), Math.ceil(size.height), gl.RGBA16F, GLOW_LEVELS),
      picture: create_target(gl, width, height, gl.SRGB8_ALPHA8),
      backdrop: create_target(gl, width, height, gl.SRGB8_ALPHA8),
    };
    this._targets.set(key, targets);
    return targets;
  }

  private _drop_oldest(): void {
    if (this._targets.size < MAX_SIZES) return;
    const [[key, targets]] = this._targets;
    for (const target of Object.values(targets)) delete_target(this._gl, target);
    this._targets.delete(key);
  }

  private _link_fields(shader: Shader, buffer: WebGLBuffer, fields: Field[], floats: number): WebGLVertexArrayObject {
    const gl = this._gl;
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    for (const { name, size } of fields) {
      const place = shader.find_attribute(name);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, floats * 4, offset * 4);
      offset += size;
    }
    return array;
  }
}
