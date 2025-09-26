import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/api";
import { jwtDecode } from "jwt-decode";


// Login Action
export const user_login = createAsyncThunk(
    'auth/customer_login',
    async (info: any, { rejectWithValue, fulfillWithValue }: any) => {
        try {
            const { data }: any = await api.post('/auth/login', info);
            // localStorage.setItem('customerToken', data.token);
            return fulfillWithValue(data);
        } catch (error: any) {
            return rejectWithValue(error.response?.data || { message: "Unknown error", data: null });
        }
    }
);

export const otp_send = createAsyncThunk(
    'auth/otp_send',
    async (info: any, { rejectWithValue, fulfillWithValue }: any) => {
        try {
            const { data }: any = await api.post('/auth/SendOtp', info);
            // localStorage.setItem('customerToken', data.token);
            return fulfillWithValue(data);
        } catch (error: any) {
            return rejectWithValue(error.response?.data || { message: "Unknown error", data: null });
        }
    }
);

export const reset_password = createAsyncThunk(
    'auth/reset_password',
    async (info: any, { rejectWithValue, fulfillWithValue }: any) => {
        try {
            const { data }: any = await api.post('/auth/resetpassword', info);
            // localStorage.setItem('customerToken', data.token);
            return fulfillWithValue(data);
        } catch (error: any) {
            return rejectWithValue(error.response?.data || { message: "Unknown error", data: null });
        }
    }
);




// End Method 
const decodeToken = (token: string | null) => {
    if (token) {
        try {
            // Our tokens are base64 encoded JSON, not proper JWTs
            const userInfo = JSON.parse(atob(token))
            return userInfo
        } catch (error) {
            console.error('Error decoding token:', error)
            return ''
        }
    } else {
        return ''
    }
}

export const authReducer = createSlice({
    name: 'auth',
    initialState: {
        loader: false,
        userInfo: decodeToken(localStorage.getItem('token')),
        errorMessage: '',
        successMessage: '',
        otpSendSuccessMessage: '',
    },
    reducers: {
        messageClear: (state) => {
            state.errorMessage = '';
            state.successMessage = '';
            state.otpSendSuccessMessage = ''
        },
        user_reset: (state) => {
            state.userInfo = '';
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(user_login.pending, (state) => {
                state.loader = true;
            })
            .addCase(user_login.rejected, (state, action: any) => {
                state.errorMessage = action.payload?.message || 'Login failed';
                state.loader = false;
            })
            .addCase(user_login.fulfilled, (state, action) => {

                localStorage.setItem('token', action.payload.token);
                const userInfo = decodeToken(action.payload.token);

                state.successMessage = action.payload.message;
                state.loader = false;
                state.userInfo = userInfo;

            })


            .addCase(otp_send.pending, (state) => {
                state.loader = true;
            })
            .addCase(otp_send.rejected, (state, action: any) => {
                state.errorMessage = action.payload?.message || 'otp failed';
                state.loader = false;
            })
            .addCase(otp_send.fulfilled, (state, action) => {

                // localStorage.setItem('token', action.payload?.data.token);
                // const userInfo = decodeToken(action.payload?.data.token);

                state.otpSendSuccessMessage = action.payload.message;
                state.loader = false;
                // state.userInfo = userInfo;

            })


            .addCase(reset_password.pending, (state) => {
                state.loader = true;
            })
            .addCase(reset_password.rejected, (state, action: any) => {
                state.errorMessage = action.payload?.message || 'otp failed';
                state.loader = false;
            })
            .addCase(reset_password.fulfilled, (state, action) => {

                // localStorage.setItem('token', action.payload?.data.token);
                // const userInfo = decodeToken(action.payload?.data.token);

                state.successMessage = action.payload?.message;
                state.loader = false;
                // state.userInfo = userInfo;

            });

            
    }
});


export const { messageClear, user_reset } = authReducer.actions
export default authReducer.reducer