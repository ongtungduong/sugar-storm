# Sugar Storm

Game luyện gõ từ tiếng Anh cho trẻ em và người học tiếng Anh: gõ đúng từ để bắn hạ đội quân kẹo ngoài hành tinh. Giao diện tiếng Việt, 4 thiên hà (Starters, Movers, Flyers, Người lớn) × 6 hành tinh.

## Chạy trên máy

```sh
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck + test + kiểm tra bộ từ + build
```

## Sửa bộ từ

- Dữ liệu: `src/data/levels/<cấp>.json`. Chạy `npm run validate:words` sau khi sửa.
- Xuất CSV để duyệt nghĩa: `npm run export:csv` (ra `exports/`).
- Bộ từ chỉ được phát hành sau khi chủ dự án đã duyệt nghĩa (`src/data/REVIEW.md`).

## Đưa lên mạng

Game là trang tĩnh, không có backend hay analytics. `vite.config.ts` dùng `base: './'`, nên bản build chạy được ở gốc tên miền lẫn ở đường dẫn con (ví dụ `https://<user>.github.io/<repo>/`).

```sh
npm run check      # phải xanh
npm run build      # ra dist/
```

Rồi tải thư mục `dist/` lên một nơi lưu trang tĩnh bất kỳ, ví dụ:

- **GitHub Pages:** đẩy repo lên GitHub, vào Settings → Pages, chọn "GitHub Actions" và dùng workflow "Static HTML" với đường dẫn `dist`; hoặc đẩy nội dung `dist/` lên nhánh `gh-pages`.
- **Cloudflare Pages:** `npx wrangler pages deploy dist --project-name sugar-storm` (cần đăng nhập `wrangler login`).

Gỡ xuống: xóa trang trên dịch vụ hoặc deploy lại commit trước. Game không lưu gì trên máy chủ; tiến độ nằm trong `localStorage` của trình duyệt người chơi.

## Nguồn tài nguyên

Xem `CREDITS.md`. Hình vẽ là SVG tự làm; âm thanh tổng hợp bằng Web Audio trong code; font Nunito (SIL OFL 1.1).
