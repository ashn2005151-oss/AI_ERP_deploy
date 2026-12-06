import axiosInstance from "../services/axiosInstance";

export const getProducts = async () => {
  const response = await axiosInstance.get("/products/");
  return response.data;
};

export const createProduct = async (productData) => {
  const response = await axiosInstance.post("/products/", productData);
  return response.data;
};

export const updateProduct = async (id, productData) => {
  const response = await axiosInstance.put(`/products/${id}/`, productData);
  return response.data;
};

export const deleteProduct = async (id) => {
  const response = await axiosInstance.delete(`/products/${id}/`);
  return response.data;
};

export const adjustStock = async (id, stockData) => {
  const response = await axiosInstance.post(`/products/${id}/stock/`, stockData);
  return response.data;
};

export const getStockAlerts = async () => {
  const response = await axiosInstance.get("/stock-alerts/");
  return response.data;
};

export const getReorderRecommendations = async () => {
  const response = await axiosInstance.get("/reorder/");
  return response.data;
};