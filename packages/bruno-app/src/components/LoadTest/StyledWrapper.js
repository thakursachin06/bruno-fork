import styled from 'styled-components';

const StyledWrapper = styled.div`
  .textbox {
    padding: 0.2rem 0.5rem;
    outline: none;
    font-size: ${(props) => props.theme.font.size.sm};
    border-radius: ${(props) => props.theme.border.radius.sm};
    background-color: ${(props) => props.theme.input.bg};
    border: 1px solid ${(props) => props.theme.input.border};
    height: 1.875rem;

    &:focus {
      border-color: ${(props) => props.theme.input.focusBorder};
    }
  }

  .field-label {
    font-size: ${(props) => props.theme.font.size.xs};
    color: ${(props) => props.theme.colors.text.muted};
  }

  .stat {
    border: 1px solid ${(props) => props.theme.border.border1};
    border-radius: ${(props) => props.theme.border.radius.base};
  }

  .stat-label {
    font-size: ${(props) => props.theme.font.size.xs};
    color: ${(props) => props.theme.colors.text.muted};
  }

  .text-pass {
    color: ${(props) => props.theme.colors.text.green};
  }

  .text-fail {
    color: ${(props) => props.theme.colors.text.danger};
  }

  .text-muted {
    color: ${(props) => props.theme.colors.text.muted};
  }

  .warning {
    color: ${(props) => props.theme.status.warning.text};
  }

  /* Our tables; uPlot's legend is a table too and keeps its own look. */
  table:not(.u-legend) {
    width: 100%;
    border-collapse: collapse;
    font-size: ${(props) => props.theme.font.size.sm};

    th,
    td {
      padding: 0.35rem 0.5rem;
      text-align: right;
    }

    th {
      border-bottom: 1px solid ${(props) => props.theme.border.border1};
    }

    /* Striped rows (k6-style) instead of row lines. surface0 is #f1f1f1 on white in light themes and
       a visible step above the background in dark ones (table.striped is nearly the dark background). */
    tbody tr:not(.group-row):nth-child(even) {
      background-color: ${(props) => props.theme.background?.surface0 || props.theme.table.striped};
    }

    th:first-child,
    td:first-child {
      text-align: left;
    }

    th {
      font-weight: 500;
      color: ${(props) => props.theme.colors.text.muted};
    }
  }

  .chart-title {
    font-size: ${(props) => props.theme.font.size.sm};
    font-weight: 500;
  }

  .chart-meta {
    font-size: ${(props) => props.theme.font.size.xs};
    color: ${(props) => props.theme.colors.text.muted};
    font-variant-numeric: tabular-nums;
  }

  .chart-y-axis {
    width: 56px;
    height: 120px;
    padding-right: 6px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-end;
    font-size: 10px;
    line-height: 1;
    color: ${(props) => props.theme.colors.text.muted};
    font-variant-numeric: tabular-nums;
  }

  .chart-plot {
    position: relative;
    flex: 1;
    height: 120px;
    cursor: crosshair;
  }

  .chart-svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .chart-grid {
    stroke: ${(props) => props.theme.border.border1};
    stroke-width: 1;
  }

  .chart-series {
    stroke: ${(props) => props.theme.textLink};
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .chart-reference {
    stroke: ${(props) => props.theme.colors.text.muted};
    stroke-width: 1;
  }

  .chart-reference-label {
    position: absolute;
    right: 0;
    transform: translateY(calc(100% + 2px));
    padding: 0 2px;
    background-color: ${(props) => props.theme.bg};
    font-size: 10px;
    color: ${(props) => props.theme.colors.text.muted};
    pointer-events: none;
  }

  .chart-crosshair {
    stroke: ${(props) => props.theme.colors.text.muted};
    stroke-width: 1;
  }

  .chart-marker {
    position: absolute;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    margin-bottom: -4px;
    border-radius: 50%;
    background-color: ${(props) => props.theme.textLink};
    box-shadow: 0 0 0 2px ${(props) => props.theme.bg};
    pointer-events: none;
  }

  .chart-x-axis {
    margin-left: 56px;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: ${(props) => props.theme.colors.text.muted};
  }

  .status-chip {
    padding: 0 6px;
    border: 1px solid currentColor;
    border-radius: ${(props) => props.theme.border.radius.sm};
    font-size: ${(props) => props.theme.font.size.xs};
    font-variant-numeric: tabular-nums;
  }

  .link-button {
    color: ${(props) => props.theme.textLink};
    background: none;
    border: none;
    cursor: pointer;
  }

  .error-list {
    font-size: ${(props) => props.theme.font.size.xs};
  }

  .chart-axis {
    stroke: ${(props) => props.theme.border.border1};
  }

  .breadcrumb {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    font-size: ${(props) => props.theme.font.size.md};
    min-width: 0;

    .breadcrumb-link {
      color: ${(props) => props.theme.colors.text.muted};

      &:hover {
        color: ${(props) => props.theme.textLink};
        text-decoration: underline;
      }
    }

    .breadcrumb-separator {
      color: ${(props) => props.theme.colors.text.muted};
      flex-shrink: 0;
    }

    .breadcrumb-current {
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .breadcrumb-rename {
      display: inline-flex;
      padding: 0.125rem;
      border-radius: ${(props) => props.theme.border.radius.sm};
      color: ${(props) => props.theme.colors.text.muted};

      &:hover {
        color: ${(props) => props.theme.textLink};
      }
    }

    .breadcrumb-input {
      font-size: ${(props) => props.theme.font.size.base};
      width: 16rem;
      max-width: 100%;
    }
  }

  .run-link {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: ${(props) => props.theme.font.size.sm};
    color: ${(props) => props.theme.textLink};
    white-space: nowrap;

    &:hover {
      text-decoration: underline;
    }

    .run-link-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background-color: ${(props) => props.theme.colors.text.green};
    }
  }

  .timing-breakdown {
    font-size: ${(props) => props.theme.font.size.sm};

    .phase-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
      cursor: help;
    }

    .phase-legend-value {
      color: ${(props) => props.theme.text};
      font-variant-numeric: tabular-nums;
    }

    .phase-swatch {
      width: 0.625rem;
      height: 0.625rem;
      border-radius: 2px;
    }

    .phase-rows {
      display: grid;
      grid-template-columns: minmax(8rem, 16rem) 1fr auto;
      gap: 0.375rem 0.75rem;
      align-items: center;
    }

    .phase-row {
      display: contents;
    }

    .phase-row-total .phase-name {
      font-weight: 500;
    }

    .phase-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .phase-total {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .phase-track {
      height: 0.75rem;
      border-radius: 2px;
      background: ${(props) => props.theme.sidebar?.bg || 'transparent'};
    }

    .phase-bar {
      display: flex;
      height: 100%;
      min-width: 2px;
      border-radius: 2px;
      overflow: hidden;
    }

    .phase-segment {
      height: 100%;
      min-width: 1px;
    }

    /* Waiting (the server) shares the response-time blue; network set-up phases are cool, local ones warm. */
    .phase-blocked { background-color: #b0b0b0; }
    .phase-dns { background-color: #9b8be0; }
    .phase-connect { background-color: #5bbfb3; }
    .phase-tls { background-color: #3d9fd1; }
    .phase-sending { background-color: #d4a237; }
    .phase-waiting { background-color: #4a86e8; }
    .phase-receiving { background-color: #6abf69; }
  }

  .compare-runs {
    .compare-slots {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      gap: 0.75rem;
      align-items: stretch;
    }

    .compare-slot {
      padding: 0.75rem 1rem;
      border: 1px solid ${(props) => props.theme.border.border1};
      border-radius: ${(props) => props.theme.border.radius.base};
      min-width: 0;
    }

    .compare-slot-title {
      font-size: ${(props) => props.theme.font.size.xs};
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: ${(props) => props.theme.colors.text.muted};
    }

    .compare-clear,
    .compare-swap {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: ${(props) => props.theme.colors.text.muted};
      border-radius: ${(props) => props.theme.border.radius.sm};

      &:hover:not(:disabled) {
        color: ${(props) => props.theme.textLink};
      }

      &:disabled {
        opacity: 0.4;
      }
    }

    .compare-swap {
      align-self: center;
      padding: 0.375rem;
      border: 1px solid ${(props) => props.theme.border.border1};
    }

    .compare-table {
      td:first-child {
        white-space: nowrap;
      }
    }

    .change {
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .change-better { color: ${(props) => props.theme.colors.text.green}; }
    .change-worse { color: ${(props) => props.theme.colors.text.danger}; }
    .change-same,
    .change-none { color: ${(props) => props.theme.colors.text.muted}; }

    .compare-only,
    .compare-differs {
      margin-left: 0.5rem;
      padding: 0 0.375rem;
      border-radius: ${(props) => props.theme.border.radius.sm};
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.status.warning.text};
      border: 1px solid currentColor;
    }

    .method {
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
    }

    @media (max-width: 700px) {
      .compare-slots {
        grid-template-columns: 1fr;
      }
    }
  }

  .run-settings summary {
    cursor: pointer;
    width: fit-content;
  }

  /* Fills the tab's height, so the request list on the right can use all of it. */
  .load-test-columns {
    flex: 1 0 auto;
    display: grid;
    grid-template-columns: minmax(320px, 3fr) minmax(280px, 2fr);
    gap: 1.25rem;
    align-items: stretch;

    @media (max-width: 900px) {
      grid-template-columns: 1fr;
    }
  }

  .run-order {
    flex: 1;
    min-width: 0;
    min-height: 0;
  }

  .run-order-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    border-bottom: 1px solid ${(props) => props.theme.border.border1};
  }

  /* Grows to the bottom of the tab; a zero basis keeps a long list from stretching the page
     (it scrolls inside instead). Never shorter than 420px. */
  .runner-list {
    flex: 1 1 0;
    min-height: 420px;
    border: 1px solid ${(props) => props.theme.border.border1};
    border-radius: ${(props) => props.theme.border.radius.base};
    overflow: hidden;
  }

  .run-order-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.5rem;
    font-size: ${(props) => props.theme.font.size.sm};
    border-bottom: 1px solid transparent;
    border-top: 2px solid transparent;

    &:hover .row-actions {
      visibility: visible;
    }

    &.is-dragging {
      opacity: 0.4;
    }

    &.is-over {
      border-top-color: ${(props) => props.theme.input.focusBorder};
    }

    &.is-excluded .request-name {
      opacity: 0.5;
    }

    .drag-handle {
      cursor: grab;
      color: ${(props) => props.theme.colors.text.muted};
    }

    .position {
      width: 1.25rem;
      text-align: right;
      font-size: ${(props) => props.theme.font.size.xs};
    }

    .row-actions {
      visibility: hidden;
      display: flex;
      gap: 0.125rem;

      button {
        padding: 0.125rem;
        border-radius: ${(props) => props.theme.border.radius.sm};
        color: ${(props) => props.theme.colors.text.muted};

        &:disabled {
          opacity: 0.3;
        }
      }
    }
  }

  .request-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    .folder-path {
      margin-left: 0.5rem;
      font-size: ${(props) => props.theme.font.size.xs};
    }
  }

  .method {
    width: 2.75rem;
    flex-shrink: 0;
    font-size: ${(props) => props.theme.font.size.xs};
    font-weight: 600;

    &.method-get { color: ${(props) => props.theme.request.methods.get}; }
    &.method-post { color: ${(props) => props.theme.request.methods.post}; }
    &.method-put { color: ${(props) => props.theme.request.methods.put}; }
    &.method-delete { color: ${(props) => props.theme.request.methods.delete}; }
    &.method-patch { color: ${(props) => props.theme.request.methods.patch}; }
    &.method-options { color: ${(props) => props.theme.request.methods.options}; }
    &.method-head { color: ${(props) => props.theme.request.methods.head}; }
    &.method-gql { color: ${(props) => props.theme.request.gql}; }
  }

  .extra-requests {
    border: 1px dashed ${(props) => props.theme.border.border1};
    border-radius: ${(props) => props.theme.border.radius.sm};
    padding: 0.375rem 0.5rem;

    .extra-title {
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
      margin-bottom: 0.25rem;
    }

    .extra-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: ${(props) => props.theme.font.size.sm};
      padding: 0.125rem 0;

      button {
        color: ${(props) => props.theme.colors.text.muted};
      }
    }
  }

  .pill-button {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.5rem;
    font-size: ${(props) => props.theme.font.size.xs};
    border: 1px solid ${(props) => props.theme.border.border1};
    border-radius: ${(props) => props.theme.border.radius.sm};

    &:disabled {
      opacity: 0.5;
    }
  }

  .link-button {
    font-size: ${(props) => props.theme.font.size.xs};
    color: ${(props) => props.theme.colors.text.muted};

    &:hover:not(:disabled) {
      text-decoration: underline;
    }
  }

  .shared-sandbox {
    code {
      font-size: 0.7rem;
      padding: 0 0.2rem;
      border-radius: 3px;
      background: rgba(128, 128, 128, 0.15);
    }

    summary {
      cursor: pointer;
    }
  }

  .segmented {
    display: inline-flex;
    align-self: flex-start;
    border: 1px solid ${(props) => props.theme.border?.border1 || props.theme.input?.border || 'rgba(128, 128, 128, 0.3)'};
    border-radius: 6px;
    overflow: hidden;

    button {
      padding: 0.3rem 0.85rem;
      font-size: 0.8125rem;
      background: transparent;
      color: inherit;
      opacity: 0.75;
    }

    button + button {
      border-left: 1px solid ${(props) => props.theme.border?.border1 || props.theme.input?.border || 'rgba(128, 128, 128, 0.3)'};
    }

    button.active {
      opacity: 1;
      font-weight: 500;
      background: ${(props) => props.theme.sidebar?.collection?.item?.activeBg || 'rgba(128, 128, 128, 0.15)'};
    }
  }

  .preview-box {
    border-radius: ${(props) => props.theme.border.radius.base};
    border: 1px solid ${(props) => props.theme.border.border1};
    padding: 0.75rem;
  }

  .profile-preview {
    min-height: 2.5rem;

    .preview-area {
      fill: ${(props) => props.theme.colors.text.muted};
      fill-opacity: 0.12;
    }

    .preview-line {
      stroke: ${(props) => props.theme.colors.text.muted};
      stroke-opacity: 0.45;
      stroke-width: 3;
    }
  }

  .textbox.with-suffix {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }

  .suffix {
    display: flex;
    align-items: center;
    padding: 0 0.5rem;
    font-size: ${(props) => props.theme.font.size.xs};
    color: ${(props) => props.theme.colors.text.muted};
    border: 1px solid ${(props) => props.theme.input.border};
    border-left: none;
    border-radius: 0 ${(props) => props.theme.border.radius.sm} ${(props) => props.theme.border.radius.sm} 0;
  }

  details.section > summary {
    cursor: pointer;
    font-size: ${(props) => props.theme.font.size.sm};
    user-select: none;
  }

  .select-menu-field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    text-align: left;

    &:disabled {
      opacity: 0.6;
    }
  }

  .select-menu-inline {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: ${(props) => props.theme.font.size.sm};
    padding: 0.125rem 0.25rem;
    border-radius: ${(props) => props.theme.border.radius.sm};

    &:hover:not(:disabled) {
      background: ${(props) => props.theme.sidebar?.collection?.item?.hoverBg || 'transparent'};
    }

    &:disabled {
      opacity: 0.5;
    }
  }

  .status-pill {
    padding: 0.125rem 0.5rem;
    border-radius: 999px;
    font-weight: 500;
    border: 1px solid ${(props) => props.theme.border.border1};

    &.status-running,
    &.status-starting {
      color: ${(props) => props.theme.status.success.text};
    }

    &.status-failed {
      color: ${(props) => props.theme.colors.text.danger};
    }
  }

  /* All metrics on one line. Each column is as wide as its label when there's room;
     when there isn't, labels truncate (full text in the tooltip) down to the value's
     width, and only below that does the row scroll sideways. */
  .summary-bar {
    display: flex;
    gap: 1.25rem;
    overflow-x: auto;
    padding: 0.875rem 1rem;
    border-radius: ${(props) => props.theme.border.radius.base};
    background: ${(props) => props.theme.sidebar?.bg || 'transparent'};

    .summary-metric {
      flex: 1 1 auto;
      min-width: min-content;
    }

    /* Grid, not flex: the text column's minimum is 0, so a label never sets the column's minimum width. */
    .summary-label {
      display: grid;
      grid-template-columns: minmax(0, max-content) auto;
      align-items: center;
      gap: 0.25rem;
      min-width: 0;
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
    }

    .summary-label-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .summary-info {
      display: inline-flex;
      flex-shrink: 0;
      cursor: help;
    }

    .summary-value {
      font-size: 1.05rem;
      margin-top: 0.25rem;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
  }

  .load-test-chart {
    .reset-button {
      font-size: ${(props) => props.theme.font.size.sm};
      padding: 0.125rem 0.5rem;
      border-radius: ${(props) => props.theme.border.radius.sm};
      background: ${(props) => props.theme.sidebar?.bg || 'transparent'};
    }
  }

  /* Charts drawn by uPlot (TimeSeriesChart): card, title and the live legend under each chart. */
  .ts-chart {
    padding: 0.75rem 0.75rem 0.5rem;
    border-radius: ${(props) => props.theme.border.radius.base};
    border: 1px solid ${(props) => props.theme.border.border1};

    .ts-chart-title {
      font-size: ${(props) => props.theme.font.size.sm};
      color: ${(props) => props.theme.colors.text.muted};
    }

    .ts-chart-plot {
      min-width: 0;
    }

    .uplot {
      font-family: inherit;
      width: auto !important;
    }

    .u-legend {
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
      margin-top: 0.25rem;

      .u-series {
        padding: 0 0.5rem;
        cursor: pointer;
      }

      .u-series > * {
        padding: 0.125rem 0.125rem;
      }

      .u-label {
        color: ${(props) => props.theme.colors.text.muted};
      }

      .u-value {
        color: ${(props) => props.theme.text};
        font-variant-numeric: tabular-nums;
      }

      /* Each entry's marker is a checkbox in the series colour: ticked while the series is in
         the chart, empty once the user clicks it off. */
      .u-marker {
        position: relative;
        border-radius: 3px;
        width: 0.875rem;
        height: 0.875rem;
        margin-right: 0.375rem;
      }

      .u-marker::after {
        content: '';
        position: absolute;
        left: 50%;
        top: 45%;
        width: 0.25rem;
        height: 0.5rem;
        border: solid #fff;
        border-width: 0 1.5px 1.5px 0;
        transform: translate(-50%, -50%) rotate(45deg);
      }

      /* uPlot fades a hidden entry's whole row; keep the empty box clearly visible instead. */
      .u-series.u-off,
      .u-off > * {
        opacity: 1;
      }

      .u-off .u-marker {
        background: transparent !important;
      }

      .u-off .u-marker::after {
        display: none;
      }

      .u-off .u-label,
      .u-off .u-value {
        opacity: 0.6;
      }
    }

    .u-over {
      overflow: visible;
    }

    .ts-tooltip {
      position: absolute;
      z-index: 10;
      min-width: 13rem;
      padding: 0.5rem 0.75rem;
      pointer-events: none;
      font-size: ${(props) => props.theme.font.size.sm};
      color: ${(props) => props.theme.text};
      background: ${(props) => props.theme.bg};
      border: 1px solid ${(props) => props.theme.border.border1};
      border-radius: ${(props) => props.theme.border.radius.base};
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
    }

    .ts-tooltip-title {
      font-weight: 600;
      margin-bottom: 0.375rem;
      white-space: nowrap;
    }

    .ts-tooltip-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.0625rem 0;
      white-space: nowrap;
    }

    .ts-tooltip-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .ts-tooltip-label {
      flex: 1;
      color: ${(props) => props.theme.colors.text.muted};
    }

    .ts-tooltip-value {
      font-variant-numeric: tabular-nums;
    }

    .u-select {
      background: ${(props) => props.theme.border.border1};
    }
  }

  .select-menu-search {
    width: 100%;
    padding: 0.375rem 0.5rem;
    outline: none;
    background: transparent;
    font-size: ${(props) => props.theme.font.size.sm};
    border-bottom: 1px solid ${(props) => props.theme.border.border1};
  }

  .request-table-card {
    border: 1px solid ${(props) => props.theme.border.border1};
    border-radius: ${(props) => props.theme.border.radius.base};
    padding: 0.875rem 1rem;

    .columns-button {
      background: ${(props) => props.theme.sidebar?.bg || 'transparent'};
      padding: 0.25rem 0.625rem;
    }
  }

  .request-table-wrapper {
    overflow-x: auto;
    max-height: 420px;
    overflow-y: auto;
  }

  .request-table {
    min-width: 1100px;

    th {
      white-space: nowrap;
      padding: 0.5rem 0.75rem;
      position: sticky;
      top: 0;
      background: ${(props) => props.theme.bg};
    }

    td {
      padding: 0.6rem 0.75rem;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .request-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;

      .method {
        width: auto;
      }
    }

    .cell-error {
      background: rgba(217, 83, 79, 0.25);
    }
  }

  .preview-area-box {
    padding-top: 2px;

    .preview-max-label {
      position: absolute;
      top: 22px;
      left: 6px;
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};
      pointer-events: none;
    }

    .preview-marker-line {
      stroke: ${(props) => props.theme.colors.text.muted};
      stroke-dasharray: 3 3;
      stroke-width: 1;
    }

    .preview-marker {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      cursor: ew-resize;
      touch-action: none;
      padding: 0;
      background: none;
      line-height: 0;

      .marker-shape {
        fill: ${(props) => props.theme.bg};
        stroke: #4a86e8;
        stroke-width: 1.5;
      }

      .marker-lines {
        stroke: #4a86e8;
        stroke-width: 1.2;
      }

      &.is-dragging .marker-shape,
      &:focus-visible .marker-shape {
        fill: rgba(74, 134, 232, 0.15);
      }

      &:disabled {
        cursor: default;
        opacity: 0.6;
      }
    }
  }

  .machine-banner {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    font-size: ${(props) => props.theme.font.size.sm};
    border-radius: ${(props) => props.theme.border.radius.base};
    color: ${(props) => props.theme.status.warning.text};
    background: ${(props) => props.theme.status.warning.background || 'rgba(234, 179, 8, 0.12)'};
    border: 1px solid ${(props) => props.theme.status.warning.border || 'rgba(234, 179, 8, 0.35)'};

    .banner-button {
      padding: 0.125rem 0.625rem;
      border-radius: ${(props) => props.theme.border.radius.sm};
      border: 1px solid currentColor;
      white-space: nowrap;
    }
  }

  .group-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
    border-bottom: 1px solid ${(props) => props.theme.border.border1};

    .group-tab {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      max-width: 12rem;
      padding: 0.375rem 0.625rem;
      font-size: ${(props) => props.theme.font.size.sm};
      color: ${(props) => props.theme.colors.text.muted};
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;

      &.is-active {
        color: ${(props) => props.theme.text};
        border-bottom-color: ${(props) => props.theme.primary?.solid || props.theme.input.focusBorder};
        font-weight: 500;
      }

      .group-share {
        font-size: ${(props) => props.theme.font.size.xs};
        padding: 0 0.375rem;
        border-radius: 999px;
        background: ${(props) => props.theme.sidebar?.bg || 'transparent'};
      }
    }

    .group-add {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.25rem 0.5rem;
      font-size: ${(props) => props.theme.font.size.xs};
      color: ${(props) => props.theme.colors.text.muted};

      &:disabled {
        opacity: 0.5;
      }
    }
  }

  .group-menu-button {
    padding: 0.375rem;
    border-radius: ${(props) => props.theme.border.radius.sm};
    border: 1px solid ${(props) => props.theme.border.border1};
    line-height: 0;
  }

  .request-table {
    .group-row td {
      font-weight: 500;
      background: ${(props) => props.theme.sidebar?.bg || 'transparent'};
    }

    .in-group .request-cell {
      padding-left: 1.75rem;
    }
  }
`;

export default StyledWrapper;
