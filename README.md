# TAPAK — As-Built Residential Digital Twin & Telemetry Console

Full-stack TypeScript monorepo implementing an **as-built residential digital twin** and operational telemetry platform for subsidized housing clusters. Each housing unit maintains a single structured model storing floorplans, electrical circuit topology, plumbing runs, and sensor slots to power design validation, resident monitoring, preventive maintenance, and 500-unit portfolio risk scoring.

## Key Capabilities

- **Lifecycle-Oriented Architecture (7 Views, 1 Model):**
  - **Studio:** Interactive floorplan & Bill-of-Materials (RAB) layout editor with PUIL electrical load validation and as-built export.
  - **Resident Dashboard:** Live appliance wattage, daily water consumption, peak-load attribution, and anomalous water-flow alerts.
  - **Technical Twin:** Circuit and plumbing topology inspection, PUIL/SNI 2398:2017 clearance compliance checks, and printable service sheets.
  - **Cluster Operations:** 500-unit portfolio map with automated maintenance visit prioritization.
  - **Collateral & Financing View:** Digital home passport, structural/electrical health index, and retrofit financing metrics.
  - **Scenario Stage:** Deterministic fault injection (gas leak, short-circuit localization, thermal rise) with time acceleration.
- **Behavioral Occupancy Simulator:** Generates realistic appliance usage sessions (`shared/src/hunian.ts`, `server/src/hunian.ts`) injected through the same telemetry ingestion path as physical ESP32 hardware nodes.
- **Explicit Uncertainty Handling:** Missing sensor slots explicitly report `ESTIMASI` or refuse to fabricate readings rather than interpolating silently.
- **Offline Intent Assistant:** On-device safety and diagnostic command matching without external cloud dependencies.

## Repository Layout

```text
.
├── shared/     # Domain schemas, KHA/SNI validators, procedural geometry, thermal/load models & intent rules
├── server/     # Event bus, device registry, digital shadow, anomaly detection, scenario engine & API
├── app/        # Frontend web console (7 lifecycle views, resident & technical inspector panels)
├── fixtures/   # Reference Type-36 template & 500-unit cluster fixture dataset
├── scripts/    # CLI portfolio reporting & verification tools
├── firmware/   # ESP32 hardware integration scaffolding
└── docs/       # Architecture specifications and module documentation
```

## Quickstart & Verification

```bash
# Install dependencies
npm install

# Run full automated test suite (450 tests: 320 shared + 130 server)
npm test

# TypeScript type checking across workspaces
npm run typecheck

# Generate 500-unit portfolio analysis report
npm run report
```
