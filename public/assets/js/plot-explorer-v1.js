/* Entry point: loaded lazily by plot-loader-v1.js when the "Explore in 3D" section nears the viewport. */
import { loadPlotData } from "./plot-data-v1.js";
import { createUI } from "./plot-ui-v1.js";
export async function mount(root) {
  const data = await loadPlotData();
  const ui = createUI(root, data);
  await ui.start();
  return ui;
}
