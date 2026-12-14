import React, { useEffect, useRef, useState } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { useTheme } from 'providers/Theme';

/**
 * The one place that knows about uPlot (https://github.com/leeoniya/uPlot), so
 * replacing the library means changing this file only.
 *
 * A time-series chart with filled areas or lines, up to two visible axes, a
 * tooltip next to the cursor with every shown series' value, and a legend under
 * the chart whose checkboxes show and hide series.
 *
 *   timestamps  seconds since 1970 (time axis), or plain seconds when `relative`
 *   series      [{ key, label, values, scale, range, color, fill, dash, width, show, format }]
 *   axes        [{ scale, side: 'left' | 'right', format }] - scales without an axis still scale
 *   syncKey     charts with the same key share the cursor
 */

const withAlpha = (hex, alpha) => {
  const value = Math.round(alpha * 255).toString(16).padStart(2, '0');
  return `${hex}${value}`;
};

const fontFamily = () => (typeof document !== 'undefined' && document.body ? getComputedStyle(document.body).fontFamily : 'sans-serif') || 'sans-serif';

const pad2 = (value) => String(value).padStart(2, '0');
const clock = (date) => `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
const elapsed = (seconds) => `${Math.floor(seconds / 60)}:${pad2(Math.round(seconds % 60))}`;

// The second under the cursor: "Dec 14, 2026 13:42:15 – 13:42:16", or "0:42 – 0:43 elapsed".
const tooltipTitle = (value, relative) => {
  if (relative) return `${elapsed(value)} – ${elapsed(value + 1)} elapsed`;
  const start = new Date(value * 1000);
  return `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} ${clock(start)} – ${clock(new Date(value * 1000 + 1000))}`;
};

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * uPlot plugin: a tooltip beside the cursor listing the shown series at that second.
 * It flips to the left of the cursor near the right edge, and only the chart under
 * the mouse shows one (charts sharing a cursor just move their markers).
 * `getSeries` returns the current series, so formats stay up to date without rebuilding.
 */
const tooltipPlugin = ({ getSeries, relative }) => {
  let tooltip;
  let hovering = false;
  const hide = () => {
    if (tooltip) tooltip.style.display = 'none';
  };

  return {
    hooks: {
      init: (u) => {
        tooltip = element('div', 'ts-tooltip');
        tooltip.setAttribute('role', 'tooltip');
        tooltip.style.display = 'none';
        u.over.appendChild(tooltip);
        u.over.addEventListener('mouseenter', () => { hovering = true; });
        u.over.addEventListener('mouseleave', () => {
          hovering = false;
          hide();
        });
      },
      setCursor: (u) => {
        const { idx, left, top } = u.cursor;
        if (!hovering || idx === null || idx === undefined || left < 0) {
          hide();
          return;
        }
        const series = getSeries();
        tooltip.replaceChildren(element('div', 'ts-tooltip-title', tooltipTitle(u.data[0][idx], relative)));
        series.forEach((item, index) => {
          if (!u.series[index + 1]?.show) return;
          const value = u.data[index + 1]?.[idx];
          const row = element('div', 'ts-tooltip-row');
          const dot = element('span', 'ts-tooltip-dot');
          dot.style.backgroundColor = item.color;
          row.append(dot, element('span', 'ts-tooltip-label', item.label), element('span', 'ts-tooltip-value', value === null || value === undefined ? '–' : item.format ? item.format(value) : `${value}`));
          tooltip.appendChild(row);
        });
        tooltip.style.display = 'block';
        const width = tooltip.offsetWidth;
        const height = tooltip.offsetHeight;
        const plotWidth = u.over.clientWidth;
        const plotHeight = u.over.clientHeight;
        tooltip.style.left = `${left + 16 + width > plotWidth ? Math.max(0, left - 16 - width) : left + 16}px`;
        tooltip.style.top = `${Math.max(0, Math.min(top - height / 2, plotHeight - height))}px`;
      }
    }
  };
};

const buildOptions = ({ width, height, series, axes, syncKey, relative, theme, getSeries }) => {
  const muted = theme.colors?.text?.muted || '#888';
  const grid = theme.border?.border1 || '#e5e5e5';
  const font = `11px ${fontFamily()}`;
  const scales = { x: { time: !relative } };
  series.forEach((item) => {
    if (scales[item.scale]) return;
    // A fixed range (e.g. 0–100 for percentages), or from 0 to a little above the highest value.
    scales[item.scale] = item.range
      ? { auto: false, range: item.range }
      : { auto: true, range: (u, min, max) => [0, max > 0 ? max * 1.1 : 1] };
  });

  return {
    width,
    height,
    cursor: { sync: syncKey ? { key: syncKey } : undefined, points: { size: 6 }, drag: { x: false, y: false } },
    // Labels only (values are in the tooltip). Solid markers in the series colour; the
    // stylesheet draws them as checkboxes.
    legend: { live: false, markers: { width: 1.5, fill: (u, index) => u.series[index].stroke(u, index) } },
    plugins: [tooltipPlugin({ getSeries, relative })],
    scales,
    series: [
      { label: relative ? 'Elapsed' : 'Time', value: (u, value) => (value === null || value === undefined ? '–' : relative ? `${value}s` : new Date(value * 1000).toLocaleTimeString()) },
      ...series.map((item) => ({
        label: item.label,
        scale: item.scale,
        show: item.show !== false,
        stroke: item.color,
        width: item.width ?? 1.5,
        dash: item.dash,
        fill: item.fill ? withAlpha(item.color, item.fill === true ? 0.18 : item.fill) : undefined,
        points: { show: false },
        spanGaps: false,
        value: (u, value) => (value === null || value === undefined ? '–' : item.format ? item.format(value) : `${value}`)
      }))
    ],
    axes: [
      {
        stroke: muted,
        font,
        grid: { stroke: grid, width: 1 },
        ticks: { stroke: grid, width: 1 },
        // Elapsed time: 0:00, 0:30, 1:00…
        ...(relative ? { values: (u, values) => values.map((value) => `${Math.floor(value / 60)}:${String(Math.round(value % 60)).padStart(2, '0')}`) } : {})
      },
      ...axes.map((axis) => ({
        scale: axis.scale,
        side: axis.side === 'right' ? 1 : 3,
        stroke: muted,
        font,
        size: 56,
        grid: { show: axis.side !== 'right', stroke: grid, width: 1 },
        ticks: { stroke: grid, width: 1 },
        values: (u, values) => values.map((value) => (axis.format ? axis.format(value) : value))
      }))
    ]
  };
};

// Rebuild the plot only when what is drawn changes (not on every new second of data).
const shapeOf = (series, axes, relative, themeKey) => JSON.stringify([
  series.map((item) => [item.key, item.label, item.scale, item.range, item.color, item.fill, item.dash, item.width, item.show]),
  axes.map((axis) => [axis.scale, axis.side]),
  relative,
  themeKey
]);

const useWidth = (node) => {
  const [width, setWidth] = useState(600);
  useEffect(() => {
    if (!node) return undefined;
    const measure = (value) => setWidth(Math.max(240, Math.floor(value)));
    measure(node.getBoundingClientRect().width || 600);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return width;
};

const TimeSeriesChart = ({ title, timestamps, series, axes = [], height = 220, syncKey, relative = false, testId, actions }) => {
  const { theme, displayedTheme } = useTheme();
  const [node, setNode] = useState(null);
  const plotRef = useRef(null);
  const width = useWidth(node);
  const data = [timestamps, ...series.map((item) => item.values)];
  const shape = shapeOf(series, axes, relative, displayedTheme);
  // Read inside effects that must not re-run for these alone.
  const latest = useRef({});
  latest.current = { data, width, height, series, axes, syncKey, relative, theme };

  useEffect(() => {
    if (!node) return undefined;
    const current = latest.current;
    const plot = new uPlot(buildOptions({ ...current, getSeries: () => latest.current.series }), current.data, node);
    plotRef.current = plot;
    return () => {
      plot.destroy();
      plotRef.current = null;
    };
  }, [node, shape]);

  useEffect(() => {
    plotRef.current?.setData(data);
  });

  useEffect(() => {
    plotRef.current?.setSize({ width, height });
  }, [width, height]);

  return (
    <div className="ts-chart flex flex-col gap-1 min-w-0" data-testid={testId}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2">
          {title && <div className="ts-chart-title">{title}</div>}
          {actions}
        </div>
      )}
      <div ref={setNode} className="ts-chart-plot" />
    </div>
  );
};

export default TimeSeriesChart;
