import axiosInstance from "../services/axiosInstance";

export const registerUser = async ({ phone, email, password }) => {
  const response = await axiosInstance.post("/auth/register/", {
    phone,
    email,
    password,
  });
  return response.data;
};

export const loginUser = async ({ identifier, password }) => {
  const response = await axiosInstance.post("/auth/login/", {
    // backend accepts phone/email/identifier
    identifier,
    password,
  });
  return response.data;
};
