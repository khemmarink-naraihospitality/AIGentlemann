export async function studioFetch(path: `/api/${string}`, options: RequestInit) {
  const {auth} = await import('./googleAuth');
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('กรุณาเข้าสู่ระบบอีกครั้ง');
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token);
  return fetch(path, {...options, headers});
}
