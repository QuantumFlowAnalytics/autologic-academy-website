# TraceMethod – Automotive Diagnostics Academy Website

Public TraceMethod – Automotive Diagnostics Academy business website and GitHub Pages publishing workflow.

## Publishing architecture

- This repository owns the approved Academy homepage and the GitHub Pages deployment workflow.
- The publishing workflow checks out `QuantumFlowAnalytics/autologic-diagnostic-library` at its `main` branch and assembles the public site from the reviewed diagnostic application and website resources.
- Changes merged into the diagnostic-library repository do **not** automatically trigger this repository's deployment workflow. A deployment run must be triggered from this repository after a library change is approved.
- The deployment workflow contains release validation for required pages, metadata, assets, sitemap entries, the 9,533-record generic DTC dataset and the assembled application.

## Release discipline

1. Make a narrow change in the owning source repository.
2. Review and merge the change into its approved branch.
3. Trigger the publishing workflow in this repository.
4. Confirm both build and deployment jobs succeed.
5. Verify the exact changed route on the public website.
6. Record the deployed commit and live verification result.

A successful source merge is not proof of publication. A successful workflow is not, by itself, proof that the intended public page is correct; live verification is required.

## Current source sync

The diagnostic-library source was updated at commit `f0557c5522f4d943f2b1c90739c7422fe5c3ed3b` to add source-linked, scope-limited OEM and SAE evidence notes to the P0171, P0300, battery-discharge, starting-fault and OBD-II guides. This Academy repository change records that source sync and triggers a fresh assembled-site publication.


## Controlled TraceMethod rebrand preview — 25 December 2026

- Preview branch: `preview/tracemethod-consolidated-2026-12-25`.
- The matching branch in `QuantumFlowAnalytics/autologic-diagnostic-library` is checked out by the preview build workflow.
- Pull-request builds on non-main refs upload an isolated `tracemethod-preview` artifact; they do not publish to GitHub Pages.
- Production publication remains restricted to the `main` branch and requires explicit owner approval after rendered preview inspection.


## Refreshed TraceMethod artwork preview — 25 December 2026

The matching diagnostic-library preview branch now contains the corrected embedded toolkit poster: TraceMethod branding, £16.99 promotional price, AUTOFIRST3 checkout code and the 18 January 2027 offer end date. Re-run the isolated full-site assembly workflow against this matching branch before final visual approval. This remains a preview-only change; production publication is still restricted to `main`.
