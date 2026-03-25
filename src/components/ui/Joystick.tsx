import { useRef, useCallback, useEffect, useState } from 'react';
import { joystickState } from '../joystickState';

const RADIUS = 60;
const KNOB_RADIUS = 22;
const MAX_DISPLACEMENT = RADIUS - KNOB_RADIUS;

export function Joystick() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const getRawAndClamped = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { raw: { x: 0, y: 0 }, clamped: { x: 0, y: 0 } };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Clamp knob visual to circle edge
    const dist = Math.sqrt(dx * dx + dy * dy);
    const clampedX = dist > MAX_DISPLACEMENT ? (dx / dist) * MAX_DISPLACEMENT : dx;
    const clampedY = dist > MAX_DISPLACEMENT ? (dy / dist) * MAX_DISPLACEMENT : dy;
    return { raw: { x: dx, y: dy }, clamped: { x: clampedX, y: clampedY } };
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    dragging.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const { raw, clamped } = getRawAndClamped(e.clientX, e.clientY);
    setKnobPos(clamped);
    joystickState.x = raw.x / MAX_DISPLACEMENT;
    joystickState.y = raw.y / MAX_DISPLACEMENT;
  }, [getRawAndClamped]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging.current) return;
    const { raw, clamped } = getRawAndClamped(e.clientX, e.clientY);
    setKnobPos(clamped);
    joystickState.x = raw.x / MAX_DISPLACEMENT;
    joystickState.y = raw.y / MAX_DISPLACEMENT;
  }, [getRawAndClamped]);

  const onPointerUp = useCallback(() => {
    dragging.current = false;
    setKnobPos({ x: 0, y: 0 });
    joystickState.x = 0;
    joystickState.y = 0;
  }, []);

  useEffect(() => {
    return () => {
      joystickState.x = 0;
      joystickState.y = 0;
    };
  }, []);

  return (
    <div
      className="absolute bottom-6 left-6 select-none touch-none"
      style={{ width: RADIUS * 2, height: RADIUS * 2 }}
    >
      {/* Outer ring */}
      <div
        ref={containerRef}
        className="absolute inset-0 rounded-full border-2 border-white/20 bg-white/5 backdrop-blur-sm"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Center crosshair */}
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20" />

        {/* Knob */}
        <div
          className="absolute rounded-full bg-white/40 shadow-lg transition-[background-color] duration-100"
          style={{
            width: KNOB_RADIUS * 2,
            height: KNOB_RADIUS * 2,
            left: RADIUS + knobPos.x - KNOB_RADIUS,
            top: RADIUS + knobPos.y - KNOB_RADIUS,
            backgroundColor: dragging.current ? 'rgba(255,255,255,0.55)' : undefined,
          }}
        />
      </div>

      {/* Label */}
      <div className="absolute -bottom-5 left-0 w-full text-center text-[10px] text-white/40">
        Rotate
      </div>
    </div>
  );
}
