export function getLoginUrl() {
  // 開発環境では既にログイン済みとしてホームに移動
  // @ts-ignore
  if (import.meta.env?.DEV) {
    return "/";
  }
  return "/login";
}
