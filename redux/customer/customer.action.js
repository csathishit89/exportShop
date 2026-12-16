// eslint-disable-next-line import/no-unresolved
import CustomerActionType from './customer.types';

export const getCustomerDataStart = (data) => ({
  type: CustomerActionType.FETCH_CUSTOMER_START,
  payload: data,
});

export const getCustomerDataSuccess = (data) => ({
  type: CustomerActionType.FETCH_CUSTOMER_SUCCESS,
  payload: data,
});

export const getCustomerDataFailure = (error) => ({
  type: CustomerActionType.FETCH_CUSTOMER_FAILURE,
  payload: error,
});

export const getCustomerDataRespReset = () => ({
  type: CustomerActionType.FETCH_CUSTOMER_RESPONSE_RESET,
});

export const getCustomerDataRespChanged = () => ({
  type: CustomerActionType.FETCH_CUSTOMER_RESPONSE_CHANGED,
});
