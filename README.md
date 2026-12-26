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

The diagnostic-library source was updated at commit `086c6e825f528340df4b6b5d0170e275b073bc6b` to refine the TraceMethod Academy overlay so it fully covers the legacy AutoLogic wordmark on the Code Reader. This Academy repository change records that source sync and triggers a fresh assembled-site publication.
