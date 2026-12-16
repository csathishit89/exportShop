/* eslint-disable import/no-unresolved */
/* eslint-disable import/prefer-default-export */
import { createSelector } from 'reselect';

const selectCustomerList = (state) => state.customer;

export const selectCustomerResponseData = createSelector(
  [selectCustomerList],
  (customer) => customer.fetchCustomerData,
);

export const selectCustomerResponse = createSelector(
  [selectCustomerList],
  (customer) => customer.fetchCustomerResponse,
);