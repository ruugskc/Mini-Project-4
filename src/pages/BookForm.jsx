import { useEffect, useRef, useState } from 'react';
import { API_URL } from '../api/books';
import { authHeaders, isLoggedIn } from '../api/auth';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

const emptyForm = { title: "", author: "", content: "" };

export default function BookForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const bookUrl = isEdit ? `${API_URL}/${encodeURIComponent(id)}` : null;
  const action = isEdit ? "수정" : "등록";
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [previousId, setPreviousId] = useState(id);
  const [form, setForm] = useState(emptyForm);
  const [originalBook, setOriginalBook] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  // alert() 대신 쓰는 자체 팝업. done이 true면 팝업을 닫을 때 목록으로 이동
  const [notice, setNotice] = useState({ text: "", done: false });
  const noticeDialog = useRef(null);

  if (id !== previousId) {
    setPreviousId(id);
    setForm(emptyForm);
    setOriginalBook(null);
    setLoadError("");
  }

  useEffect(() => {
    if (!bookUrl) return;

    const controller = new AbortController();

    async function loadBook() {
      try {
        const res = await fetch(bookUrl, { signal: controller.signal });
        if (res.status === 404) throw new Error("해당 도서를 찾을 수 없습니다.");
        if (!res.ok) throw new Error(`도서 정보를 불러오지 못했습니다. (HTTP ${res.status})`);

        const book = await res.json();
        const fields = {
          title: book.title ?? "",
          author: book.author ?? "",
          content: book.content ?? "",
        };
        if (!controller.signal.aborted) {
          setForm(fields);
          setOriginalBook(fields);
        }
      } catch (err) {
        if (!controller.signal.aborted) setLoadError(err.message);
      }
    }

    loadBook();
    return () => controller.abort();
  }, [bookUrl]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function addBook(title, author, content, now) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', ...authHeaders()},
      body: JSON.stringify({
        title: title,
        author: author,
        content: content,
        coverImageUrl: "",
        createdAt: now,
        updatedAt: now
      })
    });

    return res;
  }

  function showNotice(text, done = false) {
    setNotice({ text, done });
    noticeDialog.current?.showModal();
  }

  const handleSaveBook = async (event) => {
    event.preventDefault();
    if (saving || (isEdit && !originalBook)) return;

    const { title, author, content } = form;
    if (!title.trim() || !author.trim() || !content.trim()) {
      showNotice("⚠️ 제목, 저자, 내용을 모두 입력해 주세요.");
      return;
    }

    const changes = {};
    if (isEdit) {
      if (title !== originalBook.title) changes.title = title;
      if (author !== originalBook.author) changes.author = author;
      if (content !== originalBook.content) changes.content = content;

      if (Object.keys(changes).length === 0) {
        showNotice("변경된 항목이 없습니다.");
        return;
      }
    }

    const now = new Date().toISOString();
    setSaving(true);
    try {
      const res = isEdit
        ? await fetch(bookUrl, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json', ...authHeaders()},
            body: JSON.stringify({ ...changes, updatedAt: now })
          })
        : await addBook(title, author, content, now);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // 팝업의 '확인'을 누르거나 닫으면 목록으로 이동 (dialog의 onClose 참고)
      showNotice(`✅ 도서 ${action}이 완료되었습니다.`, true);
    } catch (err) {
      showNotice(`⚠️ 도서 ${action}에 실패했습니다.\n${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // 비로그인 접근 차단. 팝업을 닫으면(확인/ESC) 로그인 페이지로 이동
  if (!isLoggedIn()) {
    return (
      <dialog
        ref={(el) => { if (el && !el.open) el.showModal(); }}
        aria-labelledby="login-text"
        className="rounded-3 shadow p-3 text-center m-auto"
        style={{
          width: 340,
          maxWidth: "calc(100vw - 32px)",
          border: "1px solid #7cc8c6",
        }}
        onClose={() => navigate('/auth/login', { replace: true, state: { returnTo: pathname } })}
      >
        <p id="login-text" className="mb-3">로그인이 필요합니다.</p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={(event) => event.currentTarget.closest('dialog').close()}
        >
          확인
        </button>
      </dialog>
    );
  }

  if (loadError) return <p className="alert alert-danger" role="alert">{loadError}</p>;
  if (isEdit && !originalBook) return <p className="text-body-secondary" role="status">도서 정보를 불러오는 중입니다.</p>;

  return (
    <div className="col-md-8 col-lg-6 mx-auto">
      <div className="card card-outline shadow-sm">        
        <div className="card-body p-4">
          <h1 className="h3 mb-4">{isEdit ? "✏️ 도서 수정" : "📝 신규 도서 등록"}</h1>
          <p className="mb-4">{isEdit ? "수정할 도서 정보를 입력하세요" : "시스템에 등록하실 도서의 정보를 입력하세요"}</p>
          <hr />
          <form onSubmit={handleSaveBook}>
            <div className="mb-3">
              <label htmlFor="book-title" className="form-label">제목</label>
              <input
                id="book-title"
                name="title"
                type="text"
                className="form-control"
                placeholder="도서 제목을 입력하세요"
                value={form.title}
                onChange={handleChange}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="book-author" className="form-label">저자</label>
              <input
                id="book-author"
                name="author"
                type="text"
                className="form-control"
                placeholder="저자를 입력하세요"
                value={form.author}
                onChange={handleChange}
              />
            </div>
            <div className="mb-4">
              <label htmlFor="book-content" className="form-label">내용</label>
              <textarea
                id="book-content"
                name="content"
                className="form-control"
                rows={8}
                placeholder="도서 소개를 입력하세요"
                value={form.content}
                onChange={handleChange}
              />
            </div>
            <div className="d-flex gap-2 justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => navigate('/books')}
              >
                ❌ 취소
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {isEdit ? "✏️ 수정" : "📝 등록"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <dialog
        ref={noticeDialog}
        aria-labelledby="notice-text"
        className="rounded-3 shadow p-3 text-center m-auto"
        style={{
          width: 340,
          maxWidth: "calc(100vw - 32px)",
          border: "1px solid #7cc8c6",
        }}
        onClose={() => {
          if (notice.done) navigate('/books');
        }}
      >
        <p id="notice-text" className="mb-3" style={{ whiteSpace: "pre-line" }}>
          {notice.text}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => noticeDialog.current?.close()}
        >
          확인
        </button>
      </dialog>
    </div>
  );
}
