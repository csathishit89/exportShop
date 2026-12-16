/* eslint-disable import/no-unresolved */
import CustomerActionType from './customer.types';
import { decodeApiResponse } from '../common.utils';

const INITIAL_STATE = {
  	fetchCustomerResponse: null,
	fetchCustomerData: [],
};

const customerReducer = (state = INITIAL_STATE, action) => {
  switch (action.type) {
	case CustomerActionType.FETCH_CUSTOMER_SUCCESS:
		return {
			...state,
			fetchCustomerResponse: action.payload,
			fetchCustomerData: decodeApiResponse(action.payload, 'GetCustomerListKey'),
		};

	case CustomerActionType.FETCH_CUSTOMER_FAILURE:
		return { ...state, fetchCustomerData: action.payload };

	case CustomerActionType.FETCH_CUSTOMER_RESPONSE_CHANGED:
		return { ...state, fetchCustomerData: null };

	default:
		return state;
  }
};

export default customerReducer;