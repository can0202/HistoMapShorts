# Fact-Checking & Sensitive Content Policy

This policy is enforced in code starting in M1 (validators) and M5 (AI script generation & UI).

## 1. Claims & Sources

- Every historical event, date, or statistic is represented as a `Claim` with `sources` and `confidence` (`high` | `medium` | `low`).
- The LLM only **proposes** claims; the user must **verify** (`verifiedByUser: true`).
- Low-confidence or unverified claims block video export by default (with an explicit user override option accompanied by a warning).

## 2. Historical Facts vs. Hypotheticals ("What If")

- Scenes marked `isHypothetical: true` or belonging to a what-if topic **must** display the `"GIẢ ĐỊNH"` badge/label.
- Visual styling distinguishes factual scenes from hypothetical scenes.

## 3. Disputed Areas

- A user-editable `disputed-areas` dataset (schema in `@histomap/data`) flags regions, points, or labels intersecting disputed territories (e.g. South China Sea / Biển Đông).
- The application **never decides borders**; it warns the user and recommends checking official sources before publishing.

## 4. Map Illustration Note & Sources Export

- Optional automatic `"Bản đồ minh họa"` note on the final scene and in generated export descriptions.
- Optional `sources.txt` file exported alongside the MP4.
