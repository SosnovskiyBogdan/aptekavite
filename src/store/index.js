import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import medicinesReducer from "./medicinesSlice";
import suppliersReducer from "./suppliersSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    medicines: medicinesReducer,
    suppliers: suppliersReducer,
  },
});
