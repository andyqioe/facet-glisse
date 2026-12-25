/** Watches the time between frames. A slow GPU gets fewer pixels while something moves. */

/** A little more than one frame at 30 frames per second. Some browsers hold a page at that speed. */
const SLOW_MS = 36;
const PATIENCE = 10;
const STEP = 0.75;
const MIN_QUALITY = 0.5;

export class Pace {
  private _quality = 1;
  private _last_ms = 0;
  private _slow_frames = 0;
  private _was_moving = false;

  /**
   * Call this for each frame. `now_ms` is the time that the browser gives.
   * Returns the share of the full resolution for this frame. A still page is always sharp.
   */
  note_frame(now_ms: number, is_moving: boolean): number {
    const is_slow = this._was_moving && now_ms - this._last_ms > SLOW_MS;
    this._slow_frames = is_slow ? this._slow_frames + 1 : 0;
    this._last_ms = now_ms;
    this._was_moving = is_moving;
    if (this._slow_frames >= PATIENCE) this._lower_quality();
    if (!is_moving) this._quality = 1;
    return this._quality;
  }

  private _lower_quality(): void {
    this._slow_frames = 0;
    this._quality = Math.max(this._quality * STEP, MIN_QUALITY);
  }
}
