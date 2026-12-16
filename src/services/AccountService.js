import Account from "../models/Account";

export default class AccountService {
  // Приватное поле: снаружи класса недоступно
  #accounts;

  constructor(initial = []) {
    this.#accounts = initial;
  }

  authenticate(login, password) {
    return this.#accounts.find(
      (account) => account.login === login && account.password === password,
    );
  }

  register({ login, password, name }) {
    if (!login || !password || !name) {
      return { ok: false, error: "Заполните все поля" };
    }

    const exists = this.#accounts.some((account) => account.login === login);
    if (exists) {
      return { ok: false, error: "Такой логин уже занят" };
    }

    const account = new Account(login, password, name);
    this.#accounts = [...this.#accounts, account];
    return { ok: true, account };
  }
}

// Единственный экземпляр с тестовыми аккаунтами
export const accountService = new AccountService([
  new Account("admin", "admin123", "Администратор"),
  new Account("user", "user123", "Пользователь"),
]);
