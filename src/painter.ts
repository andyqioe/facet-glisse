/**
 * Paints rooms on 2D canvases.
 *
 * All rooms of a page use one GPU context, because a browser allows only a few of them.
 * A 2D canvas also keeps its picture, so the glass can read it at any time.
 */

import type { Gl } from "./gl.ts";
import { Renderer } from "./renderer.ts";
import type { Frame } from "./renderer.ts";

type Studio = { canvas: HTMLCanvasElement; gl: Gl; renderer: Renderer };

/** Null after the browser said that it cannot draw a room. */
let _studio: Studio | null | undefined;
const _visible_rooms = new Set<object>();

/** Draws one frame into `canvas`. Returns false when the GPU did not draw it. */
export function paint_room(canvas: HTMLCanvasElement, frame: Frame): boolean {
  _studio ??= _studio === null ? null : _open_studio();
  const pen = canvas.getContext("2d");
  if (!_studio || !pen) return false;
  const { gl, renderer } = _studio;
  const paper = _studio.canvas;
  const width = Math.round(frame.size.width * frame.density);
  const height = Math.round(frame.size.height * frame.density);
  paper.width = Math.max(paper.width, width);
  paper.height = Math.max(paper.height, height);
  renderer.draw(frame);
  if (gl.isContextLost()) return false;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  pen.drawImage(paper, 0, paper.height - height, width, height, 0, 0, width, height);
  if (_visible_rooms.size === 0) _close_studio();
  return true;
}

/** Fills the canvas with one color. The glass can then stand on it. */
export function paint_flat(canvas: HTMLCanvasElement, color: string): void {
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.fillStyle = color;
  pen.fillRect(0, 0, canvas.width, canvas.height);
}

/** Keeps the GPU context while somebody can see the room. */
export function hold_studio(room: object): void {
  _visible_rooms.add(room);
}

/** The last room that goes out of sight gives the GPU context back to the browser. */
export function leave_studio(room: object): void {
  _visible_rooms.delete(room);
  if (_visible_rooms.size === 0) _close_studio();
}

function _open_studio(): Studio | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  canvas.addEventListener("webglcontextlost", () => _forget_studio(canvas));
  try {
    return { canvas, gl, renderer: new Renderer(gl) };
  } catch (error) {
    if (!gl.isContextLost()) console.warn(error);
    return null;
  }
}

function _close_studio(): void {
  _studio?.gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (_studio) _studio = undefined;
}

/** The browser took the context. The next frame opens a new one. */
function _forget_studio(canvas: HTMLCanvasElement): void {
  if (_studio?.canvas === canvas) _studio = undefined;
}
