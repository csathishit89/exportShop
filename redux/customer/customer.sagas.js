import {
  takeLatest, put, all, call,
} from 'redux-saga/effects';
import CustomerActionType from './customer.types';
import { encodeJson } from '../encode-decode';
import { getCustomerList } from './customer.services';
import { 
    getCustomerDataFailure, 
    getCustomerDataRespChanged, 
    getCustomerDataSuccess
} from './customer.action';


export function* customerGetDetails({ payload }) {
  try {
    const key = 'GetCustomerListKey';
    const jsonData = {
      ShopID: payload.shopID,
      DatabaseName: payload.databaseName,
      Secratekey: key,
    };
    const listData = encodeJson(jsonData, key);
    const responseData = yield call(getCustomerList, listData);
    if (responseData.data.statusCode === '100') {
      yield put(getCustomerDataFailure(responseData.data));
    } else {
      yield put(getCustomerDataSuccess(responseData.data));
    }
  } catch (error) {
    yield put(getCustomerDataFailure(error));
  }
}

export function* customerGetDetailsReset() {
  yield put(getCustomerDataRespChanged());
}

export function* onCustomerGetStart() {
  yield takeLatest(CustomerActionType.FETCH_CUSTOMER_START, customerGetDetails);
}

export function* onResetCustomerGetStart() {
  yield takeLatest(CustomerActionType.FETCH_CUSTOMER_RESPONSE_RESET, customerGetDetailsReset);
}

export function* customerSaga() {
  yield all([
    call(onCustomerGetStart),
    call(onResetCustomerGetStart),
  ]);
}
