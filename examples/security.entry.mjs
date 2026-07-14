import { entry, parallel, series } from "../src/index.mjs";
import validate from "./steps/validate.mjs";
import audit from "./steps/audit.mjs";
import metrics from "./steps/metrics.mjs";
import finalize from "./steps/finalize.mjs";

export default entry(
  series(
    validate,
    parallel(audit, metrics),
    finalize,
  ),
);
