import { useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../lib/assets';

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function ropePath(startX, startY, endX, endY) {
  const dx = endX - startX;
  const dy = Math.max(8, endY - startY);
  const ctrlX = (startX + endX) / 2 + dx * 0.18;
  const ctrlY = startY + dy * 0.58;
  return `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
}

export default function ElementPreviewEditor({
  element,
  widget,
  device = 'desktop',
  onElementChange,
  onWidgetChange,
}) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const [pull, setPull] = useState({ x: 0, y: 0, dragging: false });
  const rope = widget?.ropeConfiguration || {};
  const position = widget?.positionConfiguration || {};
  const interaction = widget?.interactionConfiguration || {};
  const width = Number(element?.width) || 86;
  const height = Number(element?.height) || 64;
  const scale = Number(position.scale) || 1;
  const baseLen = Number(rope.length) || 102;
  const maxPull = Number(rope.maxPull) || 140;
  const attachX = Number(rope.attachmentX ?? element?.attachmentPoint?.x) || 50;
  const attachY = Number(rope.attachmentY ?? element?.attachmentPoint?.y) || 8;
  const frame = device === 'mobile' ? 390 : device === 'tablet' ? 768 : '100%';
  const elW = width;
  const elH = height;
  const svgW = Math.max(elW, 72);
  const overlap = (attachY / 100) * elH;
  const restLeft = (svgW - elW) / 2;
  const restTop = baseLen - overlap;
  const elLeft = restLeft + pull.x;
  const elTop = restTop + pull.y;
  const ropeStartX = (svgW * (Number(rope.startX) || 50)) / 100;
  const ropeEndX = elLeft + (attachX / 100) * elW;
  const ropeEndY = elTop + (attachY / 100) * elH;

  useEffect(() => {
    const onMove = (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.mode === 'pull') {
        const sensitivity = Number(rope.pullSensitivity) || 1;
        setPull({
          x: clamp((e.clientX - drag.startX) * sensitivity, -maxPull, maxPull),
          y: clamp((e.clientY - drag.startY) * sensitivity, 0, maxPull),
          dragging: true,
        });
        return;
      }
      if (drag.mode === 'move') {
        patchWidget('positionConfiguration', {
          offsetX: clamp(drag.offsetX + (e.clientX - drag.startX), -80, 80),
          offsetY: clamp(drag.offsetY + (e.clientY - drag.startY), -40, 120),
        });
        return;
      }
      if (drag.mode === 'resize') {
        patchElement({
          width: clamp(Math.round(drag.width + (e.clientX - drag.startX)), 32, 240),
          height: clamp(Math.round(drag.height + (e.clientY - drag.startY)), 32, 240),
        });
      }
    };
    const onUp = (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      if (drag.mode === 'pull') {
        const moved = Math.abs(e.clientX - drag.startX) > 4 || Math.abs(e.clientY - drag.startY) > 4;
        setPull({ x: 0, y: 0, dragging: false });
        if (!moved && drag.attachEvent) setAttachment(drag.attachEvent);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  });

  function patchElement(partial) {
    if (!element) return;
    onElementChange?.({ ...element, ...partial });
  }

  function patchWidget(section, partial) {
    onWidgetChange?.({
      ...widget,
      [section]: { ...(widget?.[section] || {}), ...partial },
    });
  }

  function setAttachment(e) {
    const box = e.currentTarget?.getBoundingClientRect?.() || e.target?.closest?.('.hang-preview-element')?.getBoundingClientRect();
    if (!box) return;
    const x = clamp(((e.clientX - box.left) / box.width) * 100, 0, 100);
    const y = clamp(((e.clientY - box.top) / box.height) * 100, 0, 100);
    patchElement({ attachmentPoint: { x, y } });
    patchWidget('ropeConfiguration', { attachmentX: x, attachmentY: y });
  }

  if (!element) {
    return <div className="grid min-h-[320px] place-items-center rounded-2xl bg-cream text-sm text-bark/50">Select an element to preview</div>;
  }

  const asset = resolveAssetUrl(element.assetUrl);
  const side = position.position === 'top-left' ? 'left' : 'right';

  return (
    <div className="overflow-hidden rounded-2xl border border-walnut/10 bg-cream">
      <div className="border-b border-walnut/10 px-3 py-2 text-xs text-bark/60">
        Interactive preview · drag the element to test pull · click the element to set the rope attachment
      </div>
      <div className="flex justify-center overflow-auto p-3">
        <div
          ref={stageRef}
          className="relative min-h-[420px] overflow-hidden rounded-xl bg-[#f7f1e8] shadow-inner ring-1 ring-walnut/10"
          style={{ width: frame, maxWidth: '100%' }}
        >
          <div
            className="absolute top-0"
            style={{
              [side]: `${12 + (Number(position.offsetX) || 0)}px`,
              top: `${Number(position.offsetY) || 0}px`,
              width: svgW,
              height: restTop + elH,
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
            }}
          >
            <svg width={svgW} height={baseLen + maxPull + elH} className="pointer-events-none absolute left-0 top-0 overflow-visible">
              <path
                d={ropePath(ropeStartX, 0, ropeEndX, ropeEndY)}
                fill="none"
                stroke={rope.color || '#8a6238'}
                strokeWidth={rope.thickness || 2}
                strokeLinecap="round"
              />
            </svg>
            <div
              className="hang-preview-element absolute cursor-grab touch-none select-none"
              style={{
                width: elW,
                height: elH,
                left: elLeft,
                top: elTop,
                transform: `rotate(${Number(position.rotation) || 0}deg)`,
                animation: pull.dragging || interaction.animationStyle === 'none' ? 'none' : undefined,
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                if (e.shiftKey) {
                  dragRef.current = {
                    mode: 'move',
                    startX: e.clientX,
                    startY: e.clientY,
                    offsetX: Number(position.offsetX) || 0,
                    offsetY: Number(position.offsetY) || 0,
                  };
                  return;
                }
                dragRef.current = {
                  mode: 'pull',
                  startX: e.clientX,
                  startY: e.clientY,
                  attachEvent: { clientX: e.clientX, clientY: e.clientY, currentTarget: e.currentTarget },
                };
                setPull({ x: 0, y: 0, dragging: true });
              }}
            >
              <img src={asset} alt="" className="pointer-events-none h-full w-full object-contain" draggable={false} />
              <span
                className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-oak shadow"
                style={{ left: `${attachX}%`, top: `${attachY}%` }}
              />
              <button
                type="button"
                className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-sm bg-walnut"
                aria-label="Resize element"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = { mode: 'resize', startX: e.clientX, startY: e.clientY, width, height };
                }}
              />
            </div>
          </div>
          <p className="absolute bottom-3 left-3 right-3 text-center text-[11px] text-bark/50">
            Drag the element to pull · click to set attachment · Shift-drag to move · corner handle to resize
          </p>
        </div>
      </div>
    </div>
  );
}
