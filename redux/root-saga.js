import { all, call } from 'redux-saga/effects';

import { loginSaga } from './login/login.sagas';

// Category
import { categorySaga } from './category/category.sagas';

// Product
import { productSaga } from './product/product.sagas';

// Order
import { orderSaga } from './order/order.sagas';

// Statistics
import { statisticsSaga } from './statistics/statistics.sagas';

// Customer
import { customerSaga } from './customer/customer.sagas';

export default function* rootSaga() {
	yield all([
		call(loginSaga),
		call(categorySaga),
		call(productSaga),
		call(orderSaga),
		call(statisticsSaga),
		call(customerSaga),
    ]);
}