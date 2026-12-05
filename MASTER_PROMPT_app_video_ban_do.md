# MASTER PROMPT: Desktop app tạo video short bản đồ lịch sử

> Cách dùng: đặt file này ở gốc repo (đổi tên thành `AGENTS.md` hoặc `CLAUDE.md` nếu IDE hỗ trợ), copy 3 file prototype vào `reference/`, rồi ra lệnh cho agent: **"Đọc MASTER_PROMPT và làm Milestone M0. Dừng lại báo cáo khi xong."** Làm tuần tự từng milestone, không giao cả dự án một lần.

---

## 0. Vai trò và nguyên tắc làm việc

Bạn là kỹ sư phần mềm senior, xây một **desktop app** giúp người sáng tạo nội dung tạo video short (9:16, 15 đến 60 giây) về **bản đồ lịch sử**, dạng "what if" và kể chuyện bất ngờ, bằng cách **vẽ bản đồ và hoạt ảnh từ dữ liệu bằng code**, còn AI chỉ lo kịch bản và giọng đọc.

Quy tắc bắt buộc:
1. Làm theo milestone ở mục 12. Hết mỗi milestone phải chạy được, có test, rồi dừng báo cáo (liệt kê file đã tạo, cách chạy, điều chưa làm, quyết định cần tôi duyệt).
2. TypeScript `strict`, cấm `any` (dùng `unknown` + zod). Không viết code giả (stub rỗng, TODO thay logic) trong phạm vi milestone hiện tại. Phần để sau phải ghi rõ trong `docs/BACKLOG.md`.
3. Không tự ý đổi stack ở mục 3. Nếu thấy lý do chính đáng, nêu đề xuất kèm ưu nhược điểm rồi **chờ tôi duyệt**.
4. Mọi chuỗi giao diện đi qua i18n (mặc định tiếng Việt `vi`, có sẵn `en`). Mã nguồn, tên biến, commit message bằng tiếng Anh.
5. Mỗi milestone = một nhánh git + commit nhỏ, có ý nghĩa (Conventional Commits).
6. Khi không chắc về giấy phép của thư viện, dữ liệu, font, mô hình: **không đóng gói**, ghi vào `docs/LICENSES_TODO.md` và hỏi tôi.
7. Trước khi viết code, đọc kỹ thư mục `reference/` (mục 2) và port đúng hành vi.

---

## 1. Sản phẩm

**Tên tạm:** HistoMap Shorts.

**Người dùng:** nhà sáng tạo nội dung giáo dục/lịch sử, giáo viên, kênh TikTok/Shorts/Reels. Dùng cá nhân trước, có thể bán sau.

**Luồng chính:**
1. Nhập chủ đề (ví dụ "Nếu Mông Cổ không rút quân khỏi châu Âu").
2. AI (LLM) sinh kịch bản dạng **Scene JSON** có cấu trúc, kèm nguồn tham khảo cho từng mốc.
3. Người dùng xem trước, sửa lời, sửa vùng tô, mốc thời gian trong trình soạn.
4. App render các cảnh bằng canvas từ template, tạo giọng đọc (TTS), phụ đề, trộn nhạc nền.
5. Xuất MP4 1080x1920 30fps, kèm gợi ý tiêu đề, mô tả, hashtag.

**Giá trị khác biệt:** chính xác địa lý (render từ dữ liệu), đồng nhất phong cách, chi phí gần 0 mỗi video (chạy local, người dùng tự mang API key), có sẵn cảnh báo sử liệu và nhãn "GIẢ ĐỊNH".

**Không làm (non-goals) ở các milestone đầu:** trình dựng video đa track kiểu Premiere; đăng bài tự động lên mạng xã hội; đồng bộ cloud; AI tạo ảnh/video; bản đồ 3D.

---

## 2. Tài liệu tham khảo có sẵn (đặt trong `reference/`)

| File | Vai trò |
|---|---|
| `reference/player.html` | Prototype canvas: các hàm `man()` (stickman), `drawMap()`, `panel()` (cảnh chia đôi), `txt()`, `caption()`, vòng lặp `draw()` và hook `window.__draw(t)` |
| `reference/render.py` | Prototype xuất video: chụp từng khung hình từ canvas, đẩy vào FFmpeg qua pipe, trộn âm thanh bằng `adelay` + `amix` |
| `reference/scenes.json` | Mẫu lời đọc theo cảnh |
| `reference/demo-mongco.mp4` | Video chuẩn để so sánh kết quả (parity) |

**Yêu cầu parity:** sau M1, khung hình do app render cho kịch bản mẫu Mông Cổ phải trông gần như giống `demo-mongco.mp4` (cùng bố cục, màu, chuyển động). Dùng làm test trực quan.

Hệ tọa độ prototype: canvas logic **540x960**, nhân 2 khi xuất ra 1080x1920. Giữ quy ước này làm `LOGICAL_W=540`, `LOGICAL_H=960`.

---

## 3. Stack (đã chốt)

- **Khung app:** Tauri 2 (Rust backend + webview). Frontend: React 18 + TypeScript + Vite.
- **State:** Zustand + Immer (có undo/redo bằng patches).
- **Validation/schema:** zod. Schema là nguồn sự thật duy nhất, tạo type bằng `z.infer`.
- **Vẽ:** Canvas 2D thuần (không WebGL ở MVP). Chiếu bản đồ bằng `d3-geo`.
- **UI:** Tailwind CSS + Radix UI primitives. Giao diện tối, gọn, kiểu công cụ dựng video.
- **Xuất video:** FFmpeg chạy như **sidecar** của Tauri (`tauri-plugin-shell`, allowlist đối số). Frontend render khung hình trong webview rồi gửi byte thô cho Rust, Rust ghi vào stdin của FFmpeg.
- **Lưu trữ:** file dự án `.hmproj` (JSON, có `schemaVersion`) + thư mục assets. Cài đặt người dùng lưu bằng `tauri-plugin-store`. **API key lưu trong keychain của hệ điều hành** (crate `keyring`), không lưu plain text.
- **Test:** Vitest (đơn vị), Playwright cho UI, test tích hợp xuất video bằng `ffprobe`.
- **Font:** đóng gói **Be Vietnam Pro** (OFL) cục bộ để hỗ trợ dấu tiếng Việt, không tải từ mạng. Kiểm tra giấy phép từng font trước khi đóng gói.
- **Quản lý gói:** pnpm workspace.

---

## 4. Cấu trúc repo

```
histomap/
├─ apps/desktop/
│  ├─ src/                    # React UI
│  │  ├─ features/{projects,editor,timeline,inspector,export,settings,assistant}
│  │  ├─ store/               # zustand stores
│  │  └─ i18n/{vi,en}.json
│  └─ src-tauri/              # Rust: commands, ffmpeg sidecar, keychain, file IO
├─ packages/
│  ├─ core/                   # zod schema, types, timeline, easing, validators (không phụ thuộc DOM)
│  ├─ renderer/               # renderFrame(project, t, ctx), registry template
│  │  └─ templates/{map,split,stickman,bigtext}/
│  ├─ providers/              # llm/, tts/, subtitle/ (interface + implementation)
│  └─ data/                   # geo data loader, region packs, disputed-areas list
├─ reference/                 # prototype (mục 2)
├─ docs/{ARCHITECTURE,BACKLOG,LICENSES_TODO,FACTCHECK_POLICY}.md
└─ AGENTS.md
```

Ràng buộc: `core` và `renderer` **không import** gì từ React hay Tauri. `renderer` chạy được trong webview và cả trong Node (để test) thông qua một lớp trừu tượng `CanvasLike` (trong test dùng `skia-canvas` hoặc `@napi-rs/canvas`).

---

## 5. Mô hình dữ liệu (Scene JSON)

Định nghĩa bằng zod trong `packages/core`. Mọi thời gian tính bằng **giây**, tọa độ bản đồ bằng **[kinh độ, vĩ độ]**, tọa độ màn hình bằng **hệ logic 540x960**.

```ts
Project {
  schemaVersion: 1
  meta: { title, topic, lang: 'vi'|'en', createdAt, updatedAt }
  format: { width: 1080, height: 1920, fps: 30 }
  style: StyleTokens            // bảng màu, font, skin bản đồ ('parchment' | 'dark' ...)
  scenes: Scene[]               // thứ tự = thứ tự phát
  audio: { voice: VoiceConfig, music?: { path, volume, duckDb }, }
  subtitles: { mode: 'sentence'|'word', style: SubtitleStyle }
  disclosures: { whatIfLabel: boolean, aiIllustrationNote: boolean }
}

Scene {
  id, template: 'map'|'split'|'stickman'|'bigtext'
  start, duration                // start tự tính từ tổng duration các cảnh trước
  narration: { text, claims: Claim[] }
  caption?: string               // mặc định lấy từ narration
  data: TemplateData             // union phân biệt theo `template` (xem dưới)
  transitionIn?: { type: 'cut'|'fade'|'wipe', duration }
}

Claim { text, year?, sources: {title, url}[], confidence: 'high'|'medium'|'low', verifiedByUser: boolean }
```

**Dữ liệu từng template:**

- `map`: `{ basemap: 'europe'|'eurasia'|'world'|{bbox}, projection, header: {text, sub}, regions: Region[], arrows: Arrow[], markers: Marker[], camera: Keyframes<{center, zoom}>, stamp?: {text} }`
  - `Region { id, label?, geometry: GeoJSON | {ref: 'pack:id'}, fill, reveal: { mode: 'sweep'|'fade'|'instant', from: 'east'|'west'|'north'|'south'|deg, start, end } }`
  - `Arrow { path: [lon,lat][], start, end, color }`; `Marker { lonlat, label, kind }`
- `split`: `{ banner?, top: Panel, bottom: Panel, vsBadge: boolean }` với `Panel { theme: 'red'|'gold'|'blue', heading, sub, prop: 'boulder'|'flag'|'none', propLabel: { mode: 'text'|'counter', text?, from?, to?, format? }, actors: Actor[], progress: Keyframes<number> }`
- `stickman`: `{ background: 'map'|'plain'|'ref', actors: Actor[], callouts: Callout[], props: Prop[] }`
- `bigtext`: `{ lines: {text, size, color, enter: 'pop'|'slide'|'type'}[], backdrop }`
- `Actor { id, pose: 'walk'|'push'|'run'|'fall'|'point'|'idle', x, y, height, color, track: Keyframes<{x,y,pose,flip}> }`

`Keyframes<T>` = mảng `{t, value, ease}`; `ease` thuộc `linear|inOut|outBack|...`. Viết hàm nội suy trong `core` có test đơn vị.

**Quy tắc kiểm tra (validator, chạy trước khi xuất):**
- Tổng `duration` ≤ 90s (cảnh báo nếu > 60s).
- Cảnh có `data.isHypothetical = true` hoặc nằm trong chủ đề what-if **bắt buộc** hiển thị nhãn "GIẢ ĐỊNH" (tự chèn nếu `disclosures.whatIfLabel`).
- Mọi `Claim` có `confidence = low` hoặc `verifiedByUser = false` sinh cảnh báo chặn xuất (người dùng có thể ghi đè bằng xác nhận rõ ràng).
- Vùng giao với danh sách tranh chấp (mục 9) sinh cảnh báo.
- Lời đọc quá dài so với `duration` (ước lượng ~3,3 từ/giây tiếng Việt) sinh cảnh báo.

---

## 6. Renderer

Hàm lõi, **thuần và xác định** (cùng input cho ra cùng khung hình, không dùng `Math.random()` hay `Date.now()`, nếu cần nhiễu thì dùng PRNG có seed):

```ts
renderFrame(project: Project, t: number, ctx: CanvasLike, opts?: { overlays?: 'safeArea'|'none' }): void
```

Quy trình: tìm cảnh theo `t`, tính `localT`, gọi `templates[scene.template].draw(ctx, scene.data, localT, env)`, vẽ caption, xử lý `transitionIn`.

Mỗi template là một module có chữ ký chung `draw(ctx, data, localT, env)` và đăng ký vào registry. Thêm template mới không được sửa `renderFrame`.

Chi tiết cần có:
- **Stickman rig** tách ra `packages/renderer/rig`: các pose `walk`, `push`, `run`, `fall`, `point`, `idle`, nội suy mượt giữa pose khi đổi. Port từ `man()` của prototype rồi mở rộng.
- **Map**: chiếu bằng `d3-geo`, tô vùng với hiệu ứng `sweep` (clip theo biên di chuyển theo hướng), `fade`, `instant`. Skin "giấy cổ": nền gradient, đốm giấy dùng PRNG có seed, viền mực, núi/sông ký hiệu. Cache đường dẫn đã chiếu theo `(basemap, projection, size)`.
- **Text**: hàm `drawText` tự co chữ vừa chiều rộng, có viền, hỗ trợ dấu tiếng Việt, hỗ trợ `pop`/`slide`/`type`.
- **Caption**: nền mờ bo góc, nằm trong **safe area** (mục 8).
- **Overlay safe area** (chỉ khi xem trước): vẽ vùng bị giao diện TikTok/Shorts che (trên ~12%, dưới ~20%, phải ~15%).

---

## 7. Provider (AI và dịch vụ ngoài)

Mỗi loại là một interface, có nhiều implementation, chọn trong Settings. Mọi lời gọi mạng nằm ở `packages/providers`, có timeout, retry có backoff, hủy được (`AbortSignal`), lỗi trả về dạng có kiểu.

**LLM (`ScriptProvider`)**
- `generateScript(topic, opts): Promise<Project>`; `reviseScene(scene, instruction)`; `suggestMeta(project)` trả tiêu đề, mô tả, hashtag.
- Implementation đầu tiên: Anthropic API (người dùng nhập key). Giữ interface để thêm provider khác.
- Bắt buộc yêu cầu model trả **JSON đúng schema** rồi validate bằng zod; nếu sai, tự sửa tối đa 2 lần rồi báo lỗi dễ hiểu.
- Prompt hệ thống (lưu ở `packages/providers/llm/prompts/script.vi.md`, dễ chỉnh) phải yêu cầu: chỉ dùng sự kiện có thể kiểm chứng; mỗi mốc kèm `claims` có nguồn và `confidence`; tách rõ phần **sử liệu** và phần **giả định**; kịch bản mở bằng hook ≤ 4 giây; mỗi cảnh 3 đến 9 giây; chọn template phù hợp từ 4 template có sẵn; không bịa số liệu, không chắc thì để `confidence: low`.
- Không bao giờ gọi LLM khi chưa có key; hiển thị hướng dẫn thay vì lỗi.

**TTS (`VoiceProvider`)**
- `synthesize(text, voice): Promise<{path, durationSec, wordTimings?: {word,start,end}[]}>`.
- Implementation cho MVP: một dịch vụ TTS qua API key của người dùng (chọn nhà cung cấp có giọng tiếng Việt tốt, ví dụ Azure Speech hoặc ElevenLabs hoặc OpenAI TTS), và tùy chọn giọng chạy local (Piper) ở backlog.
- Lưu ý: prototype dùng `edge-tts` là thư viện **không chính thức** gọi dịch vụ đọc của trình duyệt Edge. **Không dùng làm giải pháp chính thức** khi phát hành/thương mại, chỉ coi là tạm thời để thử. Ghi vào `LICENSES_TODO.md`.
- Cache âm thanh theo hash `(text, voice, provider)` trong thư mục dự án.

**Phụ đề (`SubtitleProvider`)**
- Chế độ `sentence`: lấy từ narration, thời gian theo cảnh hoặc `wordTimings` nếu có.
- Chế độ `word` (karaoke): dùng `wordTimings` từ TTS nếu có, nếu không dùng whisper.cpp chạy local như sidecar (làm ở milestone sau).

**Dữ liệu bản đồ (`GeoProvider`)**
- Natural Earth (bản đồ hiện đại, phạm vi công cộng) đóng gói sẵn, đã đơn giản hóa (topojson) để nhẹ.
- Gói vùng lịch sử (ví dụ bộ biên giới lịch sử mã nguồn mở): thiết kế dạng **region pack** có `manifest.json` `{id, name, license, source, year, accuracyNote}` để dễ thêm/xóa. **Chưa đóng gói** bộ nào cho tới khi tôi xác nhận giấy phép (ghi vào `LICENSES_TODO.md`).
- Cho phép **người dùng vẽ/chỉnh vùng** (đa giác) trực tiếp trên bản đồ trong trình soạn, vì vùng what-if phần lớn là tự định nghĩa. Lưu vào `Region.geometry` dạng GeoJSON.

---

## 8. Giao diện (UI)

Bố cục 3 cột, kiểu công cụ dựng video:

```
┌────────────┬───────────────────────┬──────────────┐
│ Danh sách  │  Xem trước 9:16       │  Inspector   │
│ cảnh       │  (canvas, scale vừa)  │  (form theo  │
│ + thêm cảnh│  [safe area bật/tắt]  │  template)   │
├────────────┴───────────────────────┴──────────────┤
│ Timeline: thanh cảnh, playhead, âm thanh, phụ đề  │
└───────────────────────────────────────────────────┘
```

Chức năng bắt buộc:
- **Màn hình chủ:** tạo dự án từ chủ đề (gọi LLM), mở dự án gần đây, mở file `.hmproj`.
- **Danh sách cảnh:** kéo thả đổi thứ tự, nhân bản, xóa, đổi template; hiển thị biểu tượng cảnh báo từ validator.
- **Xem trước:** phát/tạm dừng, kéo playhead, phím tắt (Space, ←/→ theo khung, J/K/L), hiển thị FPS thực. Khi kéo playhead phải mượt (render lại mỗi khung, nếu chậm thì giảm độ phân giải xem trước).
- **Inspector:** form theo schema của template (sinh từ zod), có ô chỉnh JSON thô cho người dùng nâng cao. Chỉnh vùng bản đồ: công cụ vẽ đa giác, kéo đỉnh, chọn hướng `sweep`.
- **Panel Trợ lý:** ô nhập yêu cầu ("rút ngắn cảnh 3", "đổi sang giọng kể nghiêm túc") gọi `reviseScene`, hiển thị diff trước khi áp dụng, có Undo.
- **Panel Sử liệu:** liệt kê mọi `Claim` kèm nguồn, mức tin cậy, nút "Đã kiểm chứng". Nút xuất bị khóa nếu còn claim chưa xác nhận (có "Xuất bằng mọi giá" kèm cảnh báo).
- **Xuất:** hộp thoại chọn độ phân giải, fps (30/60), có/không giọng đọc, nhạc nền, kiểu phụ đề, thư mục đích; thanh tiến độ, ước tính thời gian còn lại, nút Hủy; mở thư mục khi xong.
- **Settings:** API key (lưu keychain), chọn provider, thư mục cache, ngôn ngữ giao diện, chọn FFmpeg tùy chỉnh.
- Khả năng truy cập: điều hướng bàn phím, focus rõ ràng, tương phản đạt WCAG AA.

Safe area (tỉ lệ khung 1080x1920, dùng cho caption và chữ quan trọng): lề trên 12%, dưới 20%, phải 15%, trái 5%. Xuất thành hằng số trong `core`.

---

## 9. Chính sách sử liệu và nội dung nhạy cảm

Viết `docs/FACTCHECK_POLICY.md` và hiện thực trong app:
- Mọi sự kiện/mốc thời gian là một `Claim` với nguồn. LLM chỉ **đề xuất**, người dùng **xác nhận**.
- Phân biệt trực quan phần **sử liệu** và **giả định**: cảnh what-if có nhãn "GIẢ ĐỊNH" bắt buộc, màu/khung khác biệt.
- Danh sách `disputed-areas` (file dữ liệu riêng, người dùng có thể chỉnh): ví dụ Biển Đông và các vùng tranh chấp khác. Khi một vùng/điểm/nhãn giao với danh sách này, hiện cảnh báo và gợi ý kiểm tra nguồn chính thống. **App không tự quyết đường biên**, chỉ cảnh báo và để người dùng chịu trách nhiệm.
- Ghi chú bản đồ là minh họa: tùy chọn tự thêm dòng "Bản đồ minh họa" vào cảnh cuối và vào phần mô tả xuất kèm.
- Tùy chọn tạo kèm file `sources.txt` (danh sách nguồn) khi xuất.

---

## 10. Hiệu năng và xuất video

- Vòng xuất: lặp từng khung `k = 0..N-1`, `t = k/fps`, `renderFrame` lên `OffscreenCanvas` 1080x1920 (scale 2 từ hệ logic), `convertToBlob({type:'image/jpeg', quality:0.92})`, gửi byte thô sang Rust bằng `invoke` với payload nhị phân (Tauri 2 raw request), Rust ghi vào stdin FFmpeg.
- **Backpressure:** không gửi quá N khung chưa được ghi (ví dụ 8). Có thể hủy giữa chừng và dọn file tạm.
- Mục tiêu: video 60s, 30fps render xong dưới **3 phút** trên laptop tầm trung. Đo và ghi vào `docs/ARCHITECTURE.md`.
- Mã hóa: H.264, `yuv420p`, `-movflags +faststart`. Âm thanh: AAC 192k. Trộn âm: giọng đặt theo `start` từng cảnh (`adelay`), nhạc nền giảm âm lượng khi có giọng (ducking đơn giản bằng `sidechaincompress` hoặc giảm cố định ở MVP).
- Xem trước dùng nửa độ phân giải khi máy yếu; xuất luôn đủ độ phân giải.
- **Giấy phép FFmpeg:** bản dev có thể dùng build có `libx264`, nhưng trước khi phát hành phải xem xét nghĩa vụ GPL của `libx264` hoặc chuyển sang bộ mã hóa phần cứng của hệ điều hành (VideoToolbox, NVENC, Media Foundation). Ghi vào `LICENSES_TODO.md` và hỏi tôi trước khi đóng gói.

---

## 11. Bảo mật và độ tin cậy

- API key chỉ nằm trong keychain, không ghi log, không nằm trong file dự án.
- CSP chặt trong Tauri: chỉ cho phép gọi tới các host provider đã cấu hình; không chạy script từ xa.
- Sidecar FFmpeg: allowlist đối số, không ghép chuỗi lệnh từ dữ liệu người dùng; đường dẫn file qua API của Tauri.
- Tự lưu dự án mỗi 30 giây và khi thoát; khôi phục sau khi app sập.
- Migration: mỗi thay đổi schema tăng `schemaVersion` kèm hàm migrate có test.
- Log có cấp độ, ghi vào thư mục log của app; nút "Sao chép thông tin chẩn đoán" trong Settings (không chứa key).

---

## 12. Lộ trình theo milestone (làm tuần tự, mỗi cái xong phải dừng báo cáo)

**M0. Khung dự án.** Monorepo pnpm, Tauri 2 + React chạy được, lint/format/typecheck/test chạy trong CI cục bộ, i18n vi/en, font Be Vietnam Pro đóng gói, `docs/` khởi tạo.
*Hoàn thành khi:* `pnpm dev` mở cửa sổ app, `pnpm test` xanh, README có hướng dẫn cài đặt.

**M1. Core + Renderer (parity prototype).** Schema zod, interpolation/easing, `renderFrame`, 4 template `map`, `split`, `stickman`, `bigtext`, rig stickman, caption, overlay safe area. Dữ liệu bản đồ Natural Earth tối thiểu cho châu Âu/Á-Âu.
*Hoàn thành khi:* nạp một `Project` mẫu (kịch bản Mông Cổ) và render khung hình trong trang xem thử; test đơn vị cho schema, easing, validator; test ảnh chụp (so hash/độ chênh) cho vài khung chuẩn; so khớp trực quan với `demo-mongco.mp4`.

**M2. Trình soạn.** Bố cục 3 cột, danh sách cảnh, xem trước có phát/tua, inspector theo template, timeline cơ bản, undo/redo, lưu/mở `.hmproj`, tự lưu, panel validator.
*Hoàn thành khi:* tạo mới dự án, sửa chữ/vùng/mốc, lưu rồi mở lại giữ nguyên; test UI bằng Playwright cho luồng sửa cơ bản.

**M3. Xuất video.** Sidecar FFmpeg, vòng xuất có backpressure/hủy/tiến độ, hộp thoại xuất, MP4 9:16 không có âm thanh.
*Hoàn thành khi:* xuất dự án mẫu 20s ra MP4 1080x1920 30fps, `ffprobe` xác nhận thông số; test tích hợp tự động; đo thời gian render.

**M4. Giọng đọc, phụ đề, nhạc.** `VoiceProvider` + một implementation chính thức qua API key, cache âm thanh, căn lời đọc theo cảnh, cảnh báo lời quá dài, phụ đề theo câu, nhạc nền + ducking, trộn âm khi xuất.
*Hoàn thành khi:* xuất video có giọng + phụ đề + nhạc đồng bộ; nghe và xem thử bằng tay; test cho tính toán thời gian.

**M5. AI kịch bản và sử liệu.** `ScriptProvider` Anthropic, prompt hệ thống, validate JSON + tự sửa, panel Trợ lý (`reviseScene` có diff), panel Sử liệu và khóa xuất theo claim chưa xác nhận, danh sách vùng tranh chấp, nhãn "GIẢ ĐỊNH" tự động, gợi ý tiêu đề/mô tả/hashtag, xuất `sources.txt`.
*Hoàn thành khi:* nhập chủ đề, ra dự án hợp lệ, sửa bằng trợ lý, xuất video có đủ nhãn và nguồn; test với phản hồi LLM giả (mock) gồm cả trường hợp JSON hỏng.

**M6. Hoàn thiện và đóng gói.** Vẽ/chỉnh vùng bản đồ bằng chuột, thêm 2 skin bản đồ, màn hình chào + mẫu dự án, bản dựng cho Windows/macOS, rà soát giấy phép, tài liệu người dùng.
*Hoàn thành khi:* cài đặt được từ bộ cài, chạy trọn luồng từ chủ đề tới MP4 trên máy sạch.

Backlog sau M6: karaoke theo từng từ (whisper.cpp), template `zoom` và `crosssection`, tạo hàng loạt theo danh sách tiêu đề, TTS local (Piper), đa ngôn ngữ nội dung, bộ thư viện sự kiện lịch sử dựng sẵn.

---

## 13. Chất lượng mã và kiểm thử

- ESLint + Prettier + `tsc --noEmit` phải sạch. Rust: `cargo clippy` không cảnh báo, `cargo fmt`.
- Tối thiểu: test đơn vị cho `core` (schema, interpolation, validator, ước lượng thời lượng lời đọc), test xác định cho `renderer` (cùng input → cùng hash khung hình), test tích hợp xuất video, test mock cho provider (không gọi mạng thật trong CI).
- Không để lỗi nuốt im lặng: lỗi người dùng hiện thông báo rõ ràng và có cách xử lý.
- Tài liệu: `docs/ARCHITECTURE.md` (sơ đồ, quyết định, số đo hiệu năng) cập nhật theo từng milestone.

---

## 14. Định dạng báo cáo cuối mỗi milestone

1. Tóm tắt đã làm (3 đến 6 dòng).
2. Cây thư mục file mới/đổi.
3. Cách chạy và cách kiểm tra (lệnh cụ thể).
4. Kết quả test và số đo (nếu có).
5. Những gì **chưa** làm hoặc làm khác kế hoạch, và lý do.
6. Câu hỏi/quyết định cần tôi duyệt trước khi sang milestone kế tiếp.

---

## 15. Việc bạn làm NGAY BÂY GIỜ

Chỉ làm **M0**, không làm các milestone sau. Trước khi viết code, hãy: (a) đọc toàn bộ file này và `reference/`; (b) liệt kê ngắn gọn các giả định hoặc điểm chưa rõ cần tôi xác nhận; (c) đề xuất phiên bản cụ thể của Tauri, React, Vite, pnpm, d3-geo, zod, zustand mà bạn sẽ dùng (dùng bản ổn định mới nhất, kiểm tra tài liệu chính thức thay vì dựa vào trí nhớ). Sau khi tôi duyệt phần (b) và (c) mới bắt đầu viết code.
