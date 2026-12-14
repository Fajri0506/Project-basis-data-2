import request from 'supertest';
import app from '../src/app';

export async function loginAgent(email: string, password = 'Password123!') {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`Gagal login test untuk ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    agent,
    csrfToken: res.body.data.csrfToken as string,
    user: res.body.data.user,
    rawResponse: res,
  };
}
