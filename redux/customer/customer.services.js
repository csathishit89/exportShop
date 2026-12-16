import axios from 'axios';
import { API_URL } from '../const';

export const getCustomerList = (customerData) => {
  const data = {
    GetCustomerListToken: customerData,
  };
  const url = `${API_URL}GetCustomerList`;
  return axios.post(url, data, { headers: { 'Content-type': 'application/json' } });
};
