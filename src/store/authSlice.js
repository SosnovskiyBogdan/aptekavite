import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { accountService } from "../services/AccountService";
import { delay } from "../utils/delay";

// Thunk'и: createAsyncThunk создаёт actions pending / fulfilled / rejected
export const loginUser = createAsyncThunk(
  "auth/login",
  async ({ login, password }, { rejectWithValue }) => {
    await delay(700);
    const account = accountService.authenticate(login, password);
    if (!account) {
      return rejectWithValue("Неверный логин или пароль");
    }
    // В хранилище кладём простой объект без пароля
    return { login: account.login, name: account.name };
  },
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (data, { rejectWithValue }) => {
    await delay(700);
    const result = accountService.register(data);
    if (!result.ok) {
      return rejectWithValue(result.error);
    }
    return { login: result.account.login, name: result.account.name };
  },
);

const initialState = {
  user: null,
  status: "idle",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    logout(state) {
      state.user = null;
      state.status = "idle";
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },

  // extraReducers реагирует на pending / fulfilled / rejected thunk'ов
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? action.error.message;
      })
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? action.error.message;
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;
export const selectAuthError = (state) => state.auth.error;

// Глобальный спиннер только для входа и регистрации; у таблиц спиннеры локальные
export const selectIsAuthLoading = (state) => state.auth.status === "loading";
