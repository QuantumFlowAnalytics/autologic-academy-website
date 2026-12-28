# ACCD-01 source provenance

The public-route candidate at `../index.html` is the standalone v1.4-RP interactive refrigeration laboratory, reconstructed from the recovered owner-supplied v1.3 HTML and Layer C JSON plus visual references. It is self-contained and does not require a build script; the owner's original source remains unchanged in their saved files.

The files in this `source/` directory are the previous v1.4 reconstructed candidate (PR #65 and prior commits of PR #66). They are retained for comparison and traceability. **Do not run its build.py to overwrite the v1.4-RP candidate.** Its prior tests do not certify the newer interactive lab.

Owner-review browser checks: independent high/low readouts, pressure slider and derived superheat/subcooling, architecture mismatch, fan case confirmed, overcharge confirmed, compressor displacement and icing probable, thermal priority no fault reproduced, blend fault probable. New lab uses approximate case snapshots, not an OEM thermodynamic solver. No production approval implied.
