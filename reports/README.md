# Reference runs

Reviewed public counts from one Linux x64 cloud environment (four CPU quota, 16 GiB memory limit) in headless Chromium. No physical GPU was exposed through /dev/dri. No competing LLM was launched. Background activity such as dependency installation and builds was uncontrolled. The order was fixed. These smoke inputs have prior benchmark exposure. No historical or native measurements enter these tables.

| Experiment | Results | Interpretation |
|---|---|---|
| [Tiny, paired and sustained](../examples/profile.json) | [Report](tiny.md) · [JSON](tiny.json) | Diagnostic, four Dutch and four US English FLEURS recordings with a delayed derived channel. |

Tiny completed all 32 cells. D lowered macro WER by 13.44 points versus A. The fourth Dutch case alone had 199 insertions in B and 244 in C. That explains the extreme interaction. Averages from these inputs cannot justify changing either library. The 10, 30 and 60 s repeat probes all finished, with no missing measurements or false admissions in three comparisons. They use the same warm Dutch clip to predict its next pass. More devices, independent sessions, interleaved repetitions and documented competing loads are needed to select a budget.

The FLEURS source is Google FLEURS, Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [benchmark-data](https://github.com/hydra-mesh/benchmark-data) for input provenance and conversion. The shared runs contain only experiment metadata, hashed case keys, scores and timings. Use the runner SHA inside each file for exact reproduction. Render with the report command on main.
