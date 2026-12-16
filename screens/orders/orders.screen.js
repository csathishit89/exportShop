import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import DateTimePicker from '@react-native-community/datetimepicker';
import Spinner from 'react-native-loading-spinner-overlay';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useSelector, useDispatch } from 'react-redux';
import { loggedInDetails } from '../../redux/login/login.selectors';
import Code from '../../constants/ColorCodes';
import styles from './orders.styles';
import { API_URL } from '../../redux/const';
import {
  getOrderDataRespReset,
  getOrderDataStart,
} from '../../redux/order/order.action';

import {
  selectOrderResponse,
  selectOrderResponseData,
} from '../../redux/order/order.selectors';

const getLocalYyyyMmDd = (dateObj = new Date()) => {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const toDdMmYyyy = (dateObj) => {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy}`;
};

const getYesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d;
};

export default function OrdersScreen({ navigation }) {
  const dispatch = useDispatch();
  const loginData = useSelector(loggedInDetails);
  const userRecord = loginData && loginData.length > 0 ? loginData[0] : {};
  const orderResp = useSelector(selectOrderResponse);
  const orderResponseData = useSelector(selectOrderResponseData);

  const [displayedOrders, setDisplayedOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isInvoiceModalVisible, setIsInvoiceModalVisible] = useState(false);
  const [isLoading, setLoadingSpinner] = useState(false);

  const [filterMode, setFilterMode] = useState('today'); // 'today' | 'custom_date'
  const [selectedDate, setSelectedDate] = useState(getYesterday);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);

  const loadingTimeoutRef = useRef(null);
  const androidFetchTimeoutRef = useRef(null);

  const totalOrdersAmount = Array.isArray(displayedOrders)
    ? displayedOrders.reduce(
        (sum, order) => sum + Number(order?.InvoiceTotalAmount || 0),
        0
      )
    : 0;

  const formattedTotalAmount = Number.isInteger(totalOrdersAmount)
    ? String(totalOrdersAmount)
    : totalOrdersAmount.toFixed(2);

  const resolveCustomerId = () =>
    userRecord?.UserType === 'Admin' || userRecord?.UserType === 'Staff'
      ? 0
      : userRecord?.UserID;

  const stopLoading = () => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
    setLoadingSpinner(false);
  };

  const clearOrdersViewState = () => {
    setDisplayedOrders([]);
    setSelectedOrder(null);
    setIsInvoiceModalVisible(false);
  };

  const startOrderFetch = (orderDateStr) => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }

    setLoadingSpinner(true);

    loadingTimeoutRef.current = setTimeout(() => {
      setLoadingSpinner(false);
    }, 15000);

    const getOrderData = {
      shopID: userRecord?.ShopID,
      customerID: resolveCustomerId(),
      databaseName: userRecord?.DatabaseName,
      selectedOrderDate: orderDateStr,
    };

    dispatch(getOrderDataStart(getOrderData));
  };

  useEffect(() => {
    startOrderFetch(getLocalYyyyMmDd());

    return () => {
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
      if (androidFetchTimeoutRef.current) clearTimeout(androidFetchTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (orderResp !== null) {
      stopLoading();
      dispatch(getOrderDataRespReset());
    }
  }, [orderResp, dispatch]);

  useEffect(() => {
    if (Array.isArray(orderResponseData)) {
      setDisplayedOrders(orderResponseData);
      if (isLoading) {
        stopLoading();
      }
    }
  }, [orderResponseData]);

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    try {
      const [datePart, timePart] = dateString.split(' ');
      if (!datePart) return dateString;

      const [year, month, day] = datePart.split('-');
      const formattedDate =
        year && month && day ? `${day}-${month}-${year}` : datePart;

      if (!timePart) return formattedDate;

      const timePieces = timePart.split(':');
      let hours = parseInt(timePieces[0], 10);
      const minutes = timePieces[1] || '00';
      const ampm = hours >= 12 ? 'PM' : 'AM';

      hours = hours % 12;
      hours = hours ? hours : 12;
      const formattedTime = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;

      return `${formattedDate}  ${formattedTime}`;
    } catch (e) {
      return dateString;
    }
  };

  const buildThermalSlipHtml = (order, logoStyleCss) => {
    const baseUrl = String(API_URL || '').replace(/\/+$/, '');
    const items = Array.isArray(order?.Items) ? order.Items : [];

    return `
      <html>
        <head>
          <style>
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 260px;
              margin: 0 auto;
              padding: 10px;
              color: #000;
              font-size: 12px;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .logo { ${logoStyleCss} }
            .row { display: flex; justify-content: space-between; margin: 3px 0; }
            .divider { border-bottom: 1px dashed #000; margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 5px; }
            th, td { font-size: 11px; text-align: left; padding: 3px 0; }
            th { border-bottom: 1px dashed #000; }
            .text-right { text-align: right; }
          </style>
        </head>
        <body>
          <div class="center">
            <img src="${baseUrl}/images/Shop-${userRecord.ShopID}/aavinHomeIcon.png" class="logo" />
          </div>
          <div class="center">22 T.H.Road, M.R.Nagar</div>
          <div class="center">Kodungaiyur, Opp.Poorvika Mobiles</div>
          <div class="center">Chennai - 600118</div>
          <div class="center">Ph: 9444453137/9790768604</div>

          <div class="divider"></div>

          <div class="row">
            <span style="font-size:10px">Bill No: ${order.InvoiceID}</span>
            <span style="font-size:10px">Date: ${order.InvoiceDateTime}</span>
          </div>

          <div class="row">
            <span>Name: </span>
            <span>${order.CustomerName || 'Walk-in'}</span>
          </div>

          <div class="row">
            <span>Mobile: </span>
            <span>${order.CustomerPhoneNumber || '-'}</span>
          </div>

          <div class="divider"></div>

          <table>
            <thead>
              <tr>
                <th>ITEM</th>
                <th class="center">QTY</th>
                <th class="text-right">AMT</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (item) => `
                <tr>
                  <td>${item.ProductName}</td>
                  <td class="center">${item.Quantity}</td>
                  <td class="text-right">₹${item.Amount}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <div class="divider"></div>

          <div class="row bold" style="font-size: 13px;">
            <span>Total:</span>
            <span>₹${order.InvoiceTotalAmount}</span>
          </div>

          <div class="row bold" style="font-size: 13px;">
            <span>Cash Value:</span>
            <span>₹${order.CashValue}</span>
          </div>

          <div class="row bold" style="font-size: 13px;">
            <span>Balance:</span>
            <span>₹${order.CashBalance}</span>
          </div>

          <div class="divider"></div>

          <div class="center" style="margin-top: 10px;">THANK YOU! VISIT AGAIN</div>
        </body>
      </html>
    `;
  };

  const handle_thermal_downloadInvoice = async (order) => {
    try {
      const htmlAtmSlip = buildThermalSlipHtml(order, 'width: 60%; height: auto;');
      await Print.printAsync({
        html: htmlAtmSlip,
        width: 164,
      });
    } catch (error) {
      console.error('Failed to print thermal invoice', error);
      Alert.alert('Error', 'Could not print invoice.');
    }
  };

  const handle_thermal_share_Invoice = async (order) => {
    try {
      const htmlAtmSlip = buildThermalSlipHtml(order, 'width: 60%; height: 6%;');
      const { uri } = await Print.printToFileAsync({
        html: htmlAtmSlip,
        width: 164,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Invoice_${order.InvoiceID}`,
        });
      } else {
        Alert.alert('Success', `Invoice PDF saved to: ${uri}`);
      }
    } catch (error) {
      console.error('Failed to generate PDF', error);
      Alert.alert('Error', 'Could not generate invoice PDF.');
    }
  };

  const handlePreviousDayPress = () => {
    setFilterMode('custom_date');
    setIsCalendarVisible(true);
  };

  const handleDateChange = (event, chosenDate) => {
    if (Platform.OS === 'android') {
      setIsCalendarVisible(false);
    }

    if (event?.type === 'dismissed' || !chosenDate) {
      return;
    }

    const nextDate = chosenDate instanceof Date ? chosenDate : new Date(chosenDate);
    if (Number.isNaN(nextDate.getTime())) {
      return;
    }

    const formattedDate = getLocalYyyyMmDd(nextDate);

    clearOrdersViewState();
    setSelectedDate(nextDate);
    setFilterMode('custom_date');

    if (Platform.OS === 'android') {
      if (androidFetchTimeoutRef.current) {
        clearTimeout(androidFetchTimeoutRef.current);
      }
      androidFetchTimeoutRef.current = setTimeout(() => {
        startOrderFetch(formattedDate);
      }, 150);
    } else {
      startOrderFetch(formattedDate);
    }
  };

  const renderOrderItem = ({ item }) => {
    const totalItems = Array.isArray(item.Items)
      ? item.Items.reduce((sum, orderItem) => sum + Number(orderItem.Quantity || 0), 0)
      : 0;

    return (
      <TouchableOpacity
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          padding: 16,
          marginHorizontal: 16,
          marginVertical: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05,
          shadowRadius: 2,
          elevation: 2,
        }}
        activeOpacity={0.7}
        onPress={() => {
          setSelectedOrder(item);
          setIsInvoiceModalVisible(true);
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome
              name="file-text-o"
              size={15}
              color="#1C7ED6"
              style={{ marginRight: 6 }}
            />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#212529' }}>
              Invoice #{item.InvoiceID}
            </Text>
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#2E7D32' }}>
            ₹{item.InvoiceTotalAmount}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <FontAwesome
            name="user-circle-o"
            size={13}
            color="#495057"
            style={{ marginRight: 6 }}
          />
          <Text style={{ fontSize: 13, fontWeight: '600', color: '#495057' }}>
            Created by:{' '}
            <Text style={{ color: '#1C7ED6', fontWeight: '700' }}>
              {item.CreatedByName || '-'}
            </Text>
          </Text>
        </View>

        <View style={{ height: 1, backgroundColor: '#F1F3F5', marginVertical: 6 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <FontAwesome
              name="calendar"
              size={13}
              color="#868E96"
              style={{ marginRight: 6 }}
            />
            <Text style={{ fontSize: 12, color: '#868E96', fontWeight: '500' }}>
              {formatDateTime(item.InvoiceDateTime)}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#F1F8E9',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 6,
            }}
          >
            <FontAwesome
              name="shopping-basket"
              size={12}
              color="#2E7D32"
              style={{ marginRight: 5 }}
            />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#2E7D32' }}>
              {totalItems} Item{totalItems !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#F8F9FA' }]}>
      {/* Top Header: Orders on Left, Total Order Value on Right */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 14,
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#F0F0F0',
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#212529' }}>Orders</Text>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: '#868E96' }}>
            {filterMode === 'today' ? 'Today Total' : `${toDdMmYyyy(selectedDate)} Total`}
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#2E7D32' }}>
            ₹{formattedTotalAmount}
          </Text>
        </View>
      </View>

      {/* Previous Day (Calendar) | Today Bar */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: '#F0F0F0',
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePreviousDayPress}
          style={{
            flex: 1,
            flexDirection: 'row',
            paddingVertical: 9,
            paddingHorizontal: 10,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 8,
            backgroundColor:
              filterMode === 'custom_date' ? Code.primary || '#1C7ED6' : '#F1F3F5',
          }}
        >
          <FontAwesome
            name="calendar"
            size={14}
            color={filterMode === 'custom_date' ? '#FFFFFF' : '#495057'}
            style={{ marginRight: 6 }}
          />
          <Text
            numberOfLines={1}
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: filterMode === 'custom_date' ? '#FFFFFF' : '#495057',
            }}
          >
            {filterMode === 'custom_date' ? toDdMmYyyy(selectedDate) : 'Previous Day'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setIsCalendarVisible(false);
            clearOrdersViewState();
            setFilterMode('today');
            startOrderFetch(getLocalYyyyMmDd());
          }}
          style={{
            flex: 1,
            paddingVertical: 9,
            paddingHorizontal: 10,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 8,
            backgroundColor:
              filterMode === 'today' ? Code.primary || '#1C7ED6' : '#F1F3F5',
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: '700',
              color: filterMode === 'today' ? '#FFFFFF' : '#495057',
            }}
          >
            Today
          </Text>
        </TouchableOpacity>
      </View>

      {/* Calendar Picker */}
      {isCalendarVisible &&
        (Platform.OS === 'ios' ? (
          <View
            style={{
              backgroundColor: '#FFFFFF',
              paddingHorizontal: 16,
              paddingBottom: 10,
              borderBottomWidth: 1,
              borderBottomColor: '#F0F0F0',
            }}
          >
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="inline"
              maximumDate={new Date()}
              onChange={handleDateChange}
            />
            <TouchableOpacity
              onPress={() => setIsCalendarVisible(false)}
              style={{
                alignSelf: 'flex-end',
                backgroundColor: Code.primary || '#1C7ED6',
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 6,
                marginTop: 4,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="calendar"
            maximumDate={new Date()}
            onChange={handleDateChange}
          />
        ))}

      <FlatList
        data={displayedOrders}
        renderItem={renderOrderItem}
        keyExtractor={(item) => String(item.InvoiceID)}
        contentContainerStyle={{ paddingVertical: 12 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <Text style={{ fontSize: 32, marginBottom: 8 }}>📦</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#495057' }}>
              {isLoading ? 'Loading orders...' : 'No orders found'}
            </Text>
          </View>
        }
      />

      {/* Invoice Detail & Download Modal */}
      <Modal
        visible={isInvoiceModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsInvoiceModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: '85%',
              padding: 20,
            }}
          >
            {/* Modal Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottomWidth: 1,
                borderBottomColor: '#F1F3F5',
                paddingBottom: 12,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#212529' }}>
                Invoice #{selectedOrder?.InvoiceID}
              </Text>
              <TouchableOpacity onPress={() => setIsInvoiceModalVisible(false)}>
                <FontAwesome name="times" size={20} color="#868E96" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 16 }}
            >
              {selectedOrder && (
                <>
                  {/* Meta Details */}
                  <View
                    style={{
                      marginBottom: 16,
                      backgroundColor: '#F8F9FA',
                      padding: 12,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 13, color: '#495057', marginBottom: 4 }}>
                      <Text style={{ fontWeight: '700' }}>Date & Time:</Text>{' '}
                      {formatDateTime(selectedOrder.InvoiceDateTime)}
                    </Text>
                    <Text style={{ fontSize: 13, color: '#495057', marginBottom: 4 }}>
                      <Text style={{ fontWeight: '700' }}>Customer:</Text>{' '}
                      {selectedOrder.CustomerName || 'Walk-in Customer'} (
                      {selectedOrder.CustomerPhoneNumber || '-'})
                    </Text>
                    <Text style={{ fontSize: 13, color: '#495057' }}>
                      <Text style={{ fontWeight: '700' }}>Created By:</Text>{' '}
                      {selectedOrder.CreatedByName}
                    </Text>
                  </View>

                  {/* Items List Table Header */}
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: '#212529',
                      marginBottom: 8,
                    }}
                  >
                    Ordered Items
                  </Text>

                  {selectedOrder.Items.map((prod, index) => (
                    <View
                      key={index}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: '#F1F3F5',
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ fontSize: 14, fontWeight: '600', color: '#212529' }}
                        >
                          {prod.ProductName}
                        </Text>
                        <Text style={{ fontSize: 12, color: '#868E96' }}>
                          Qty: {prod.Quantity} {prod.Unit ? `(${prod.Unit})` : ''}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#2E7D32' }}>
                        ₹{prod.Amount}
                      </Text>
                    </View>
                  ))}

                  {/* Grand Total */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginTop: 16,
                      paddingTop: 12,
                      borderTopWidth: 2,
                      borderTopColor: '#E9ECEF',
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#212529' }}>
                      Grand Total
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#2E7D32' }}>
                      ₹{selectedOrder.InvoiceTotalAmount}
                    </Text>
                  </View>

                  {/* Cash Value */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginTop: 16,
                      paddingTop: 12,
                      borderTopWidth: 2,
                      borderTopColor: '#E9ECEF',
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#212529' }}>
                      Cash Value
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#2E7D32' }}>
                      ₹{selectedOrder.CashValue}
                    </Text>
                  </View>

                  {/* Balance */}
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginTop: 16,
                      paddingTop: 12,
                      borderTopWidth: 2,
                      borderTopColor: '#E9ECEF',
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#212529' }}>
                      Balance
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#2E7D32' }}>
                      ₹{selectedOrder.CashBalance}
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>

            {/* Download / Share Button */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 16,
                paddingTop: 12,
                borderTopWidth: 2,
                borderTopColor: '#E9ECEF',
              }}
            >
              <TouchableOpacity
                style={{
                  backgroundColor: Code.primary || '#1C7ED6',
                  borderRadius: 10,
                  paddingVertical: 16,
                  padding: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 12,
                }}
                activeOpacity={0.8}
                onPress={() => handle_thermal_downloadInvoice(selectedOrder)}
              >
                <FontAwesome
                  name="eye"
                  size={16}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                  Invoice PDF
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  backgroundColor: Code.primary || '#1C7ED6',
                  borderRadius: 10,
                  paddingVertical: 16,
                  padding: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 12,
                }}
                activeOpacity={0.8}
                onPress={() => handle_thermal_share_Invoice(selectedOrder)}
              >
                <FontAwesome
                  name="share"
                  size={16}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                  Invoice PDF
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Spinner
        visible={isLoading}
        textContent="Loading..."
        textStyle={styles.loadingText}
        color={Code.primary_medium}
        animation="slide"
      />
    </SafeAreaView>
  );
}
