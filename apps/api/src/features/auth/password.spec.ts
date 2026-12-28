import { generateTemporaryPassword } from './password';

describe('generateTemporaryPassword', () => {
  it('12 символов без похожих друг на друга, каждый раз новый', () => {
    const passwords = Array.from({ length: 50 }, generateTemporaryPassword);
    for (const password of passwords) {
      expect(password).toMatch(/^[a-zA-Z2-9]{12}$/);
      expect(password).not.toMatch(/[0O1lIio]/);
    }
    expect(new Set(passwords).size).toBe(50);
  });
});
