import { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_URL } from '../api/books';
import { setAccessToken } from '../api/auth';

export default function Login() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const navigate = useNavigate();
	const { state } = useLocation();
	const bookPath = state?.returnTo;
	const returnTo = typeof bookPath === "string" && /^\/books\/[^/?#]+(\/edit)?$/.test(bookPath)
		? bookPath
		: "/books";
	const [submitting, setSubmitting] = useState(false);

	// alert() 대신 쓰는 자체 팝업. done이 true면 팝업을 닫을 때 목록으로 이동
	const [notice, setNotice] = useState({ text: "", done: false });
	const noticeDialog = useRef(null);

	// 이메일/비밀번호 입력 이벤트 핸들러
	function handleEmailChange(event) {
		setEmail(event.target.value);
	}
	function handlePasswordChange(event) {
		setPassword(event.target.value);
	}

	function showNotice(text, done = false) {
		setNotice({ text, done });
		noticeDialog.current?.showModal();
	}

	const handleLogin = async (event) => {
		event.preventDefault();

		if(!email.trim() || !password.trim()) {
			showNotice("⚠️ 아이디, 비밀번호를 모두 입력해 주세요.");
			return;
		}

		if (submitting) return;

		setSubmitting(true);
		
		try {
			const url = new URL("/auth/login", API_URL);
			const response = await fetch(url, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email: email.trim(), password }),
			});
			if (!response.ok) {
				const error = await response.json().catch(() => null);
				throw new Error(error?.message || `로그인 요청 실패 (HTTP ${response.status})`);
			}

			const data = await response.json();
			if (typeof data.accessToken !== "string" || !data.accessToken.trim()) {
				throw new Error("로그인 응답에 인증 토큰이 없습니다.");
			}

			setAccessToken(data.accessToken, data.nickname);
			showNotice("✅ 로그인에 성공했습니다.", true);
		} catch (err) {
			showNotice("⚠️ 로그인에 실패했습니다.\n" + err.message);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="col-md-8 col-lg-5 mx-auto">
			<div className="card card-outline shadow-sm">
				<div className="card-body p-4">
					<h1 className="h3 mb-4">🔐 로그인</h1>
					<p className="mb-4">이메일과 비밀번호를 입력하세요</p>
					<hr />
					<form onSubmit={handleLogin}>
						<div className="mb-3">
							<label htmlFor="login-email" className="form-label">이메일</label>
							<input
								id="login-email"
								name="email"
								type="text"
								className="form-control"
								placeholder="이메일을 입력하세요"
								value={email}
								onChange={handleEmailChange}
							/>
						</div>
						<div className="mb-4">
							<label htmlFor="login-password" className="form-label">비밀번호</label>
							<input
								id="login-password"
								name="password"
								type="password"
								className="form-control"
								placeholder="비밀번호를 입력하세요"
								value={password}
								onChange={handlePasswordChange}
							/>
						</div>
						<div className="d-flex gap-2 justify-content-end">
							<button
								type="button"
								className="btn btn-outline-secondary"
								onClick={() => navigate("/auth/signup")}
							>
								📝 회원가입
							</button>
							<button type="submit" className="btn btn-primary" disabled={submitting}>
								{submitting ? "로그인 중…" : "🔑 로그인"}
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
					if (notice.done) navigate(returnTo, { replace: true });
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
