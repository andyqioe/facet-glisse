/** Keeps the picture of one room correct: its size, its scene, and its sleep while nobody can see it. */

import { read_colors } from "./colors.ts";
import { Pace } from "./pace.ts";
import { hold_studio, leave_studio, paint_flat, paint_room } from "./painter.ts";
import { ease_scene } from "./scene.ts";
import type { Scene } from "./scene.ts";
import { plan_stand } from "./stand.ts";
import type { Size } from "./stand.ts";

/** A canvas with two px for each CSS px has smooth edges on each screen. */
const MIN_DENSITY = 2;
/** Above this number of px, a small GPU becomes slow. */
const MAX_PIXELS = 5e6;
/** The room wakes a little before the reader sees it. */
const WAKE_MARGIN = "160px";
const MAX_FAILURES = 3;
/** After a pause, the first step of a movement is not longer than this. */
const MAX_STEP_MS = 34;
/** Glisse stops to draw the glass below an element with this attribute. */
const SLEEP_NAME = "data-glisse-refraction";
const STILL_QUERY = "(prefers-reduced-motion: reduce)";

export class RoomView {
  private readonly _room: HTMLElement;
  private readonly _canvas: HTMLCanvasElement;
  private readonly _size_watcher: ResizeObserver;
  private readonly _sight_watcher: IntersectionObserver;
  private readonly _pace = new Pace();
  private _size: Size = { width: 0, height: 0 };
  private _target: Scene | null = null;
  private _shown: Scene | null = null;
  private _is_awake = true;
  private _frame_id = 0;
  private _last_ms = 0;
  private _picture_count = 0;
  private _failure_count = 0;

  constructor(room: HTMLElement, canvas: HTMLCanvasElement) {
    this._room = room;
    this._canvas = canvas;
    this._size_watcher = new ResizeObserver(([entry]) => this._change_size(entry.contentRect));
    this._sight_watcher = new IntersectionObserver((entries) => this._change_sight(entries[entries.length - 1]), {
      rootMargin: WAKE_MARGIN,
    });
    hold_studio(this);
    this._size_watcher.observe(canvas);
    this._sight_watcher.observe(room);
  }

  /** The first scene is there at once. After that, the light and the crystal move to each new scene. */
  show(scene: Scene): void {
    this._target = scene;
    this._shown ??= scene;
    this._failure_count = 0;
    this._ask_frame();
  }

  close(): void {
    cancelAnimationFrame(this._frame_id);
    this._size_watcher.disconnect();
    this._sight_watcher.disconnect();
    leave_studio(this);
  }

  private _change_size({ width, height }: Size): void {
    this._size = { width, height };
    /** The browser calls this before it shows the new size. Thus the picture is never stretched. */
    this._draw(performance.now());
  }

  private _change_sight({ isIntersecting: is_awake }: IntersectionObserverEntry): void {
    if (is_awake === this._is_awake) return;
    this._is_awake = is_awake;
    if (is_awake) return this._wake();
    leave_studio(this);
    this._room.setAttribute(SLEEP_NAME, "off");
  }

  private _wake(): void {
    hold_studio(this);
    this._room.removeAttribute(SLEEP_NAME);
    this._shown = this._target;
    this._ask_frame();
  }

  private _ask_frame(): void {
    const is_waiting = this._frame_id !== 0;
    if (is_waiting || !this._is_awake) return;
    this._frame_id = requestAnimationFrame((now_ms) => {
      this._frame_id = 0;
      this._draw(now_ms);
    });
  }

  private _draw(now_ms: number): void {
    const has_area = this._size.width > 0 && this._size.height > 0;
    if (!this._target || !this._shown || !has_area) return;
    const scene = this._step_scene(this._shown, this._target, now_ms);
    const is_moving = scene !== this._target;
    const colors = read_colors(getComputedStyle(this._room));
    const density = this._find_density() * this._pace.note_frame(now_ms, is_moving);
    const stand = plan_stand(this._size, scene, colors);
    const is_painted = paint_room(this._canvas, { size: this._size, density, colors, scene, stand });
    if (!is_painted) return this._try_again();
    this._shown = scene;
    this._failure_count = 0;
    this._canvas.dataset.frame = String(++this._picture_count);
    if (is_moving) this._ask_frame();
  }

  /** The browser can take the GPU away for a moment. When it does not come back, the wall stays flat. */
  private _try_again(): void {
    if (++this._failure_count < MAX_FAILURES) return this._ask_frame();
    paint_flat(this._canvas, getComputedStyle(this._room).backgroundColor);
  }

  private _step_scene(shown: Scene, target: Scene, now_ms: number): Scene {
    const elapsed_ms = Math.min(now_ms - this._last_ms, MAX_STEP_MS);
    this._last_ms = now_ms;
    return matchMedia(STILL_QUERY).matches ? target : ease_scene(shown, target, elapsed_ms);
  }

  private _find_density(): number {
    const { width, height } = this._size;
    return Math.min(Math.max(devicePixelRatio, MIN_DENSITY), Math.sqrt(MAX_PIXELS / (width * height)));
  }
}
