import React, { useState, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSelector, useDispatch } from 'react-redux';
import styles from './statistics.styles';
import { loggedInDetails } from '../../redux/login/login.selectors';
import {
  fetchTotalOrdersRespReset,
  fetchTotalOrdersStart,
  fetchTotalRevenueProfitRespReset,
  fetchTotalRevenueProfitStart,
  fetchMonthRevenueProfitRespReset,
  fetchMonthRevenueProfitStart,
  fetchTopTenProductSalesRespReset,
  fetchTopTenProductSalesStart,
  fetchOneWeekSalesOrderStart,
  fetchOneWeekSalesOrderRespReset,
} from '../../redux/statistics/statistics.action';
import {
  selectTotalOrdersData,
  selectTotalOrdersResponse,
  selectTotalRevenueProfitData,
  selectTotalRevenueProfitResponse,
  selectMonthRevenueProfitData,
  selectMonthRevenueProfitResponse,
  selectTopTenProductSalesData,
  selectTopTenProductSalesResponse,
  selectOneWeekSalesOrderData,
  selectOneWeekSalesOrderResponse,
} from '../../redux/statistics/statistics.selectors';

const MONTHS = [
  { label: 'January', short: 'Jan', value: 1 },
  { label: 'February', short: 'Feb', value: 2 },
  { label: 'March', short: 'Mar', value: 3 },
  { label: 'April', short: 'Apr', value: 4 },
  { label: 'May', short: 'May', value: 5 },
  { label: 'June', short: 'Jun', value: 6 },
  { label: 'July', short: 'Jul', value: 7 },
  { label: 'August', short: 'Aug', value: 8 },
  { label: 'September', short: 'Sep', value: 9 },
  { label: 'October', short: 'Oct', value: 10 },
  { label: 'November', short: 'Nov', value: 11 },
  { label: 'December', short: 'Dec', value: 12 },
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const EMPTY_MONTH_STATS = {
  month_revenue: 0,
  month_profit: 0,
};

const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`;

const formatCompactINR = (amount) => {
  const num = Number(amount || 0);
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(1)}L`;
  }
  if (num >= 1000) {
    return `₹${(num / 1000).toFixed(1)}k`;
  }
  return `₹${Math.round(num)}`;
};

const formatDisplayDate = (dateObj) => {
  const day = String(dateObj.getDate()).padStart(2, '0');
  const monthShort = MONTHS[dateObj.getMonth()]?.short || '';
  const year = dateObj.getFullYear();
  return `${day} ${monthShort} ${year}`;
};

const formatShortDayMonth = (dateObj) => {
  const day = String(dateObj.getDate()).padStart(2, '0');
  const monthShort = MONTHS[dateObj.getMonth()]?.short || '';
  return `${day} ${monthShort}`;
};

const formatAPIDate = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const startOfDay = (dateObj) =>
  new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());

const addDays = (dateObj, days) => {
  const next = new Date(dateObj);
  next.setDate(next.getDate() + days);
  return next;
};

const isSameDay = (d1, d2) =>
  d1.getFullYear() === d2.getFullYear() &&
  d1.getMonth() === d2.getMonth() &&
  d1.getDate() === d2.getDate();

const normalizeMonthStats = (rawData) => {
  if (!rawData) {
    return EMPTY_MONTH_STATS;
  }
  const record = Array.isArray(rawData) ? rawData[0] : rawData;
  if (!record || typeof record !== 'object') {
    return EMPTY_MONTH_STATS;
  }
  return {
    month_revenue: Number(record.month_revenue) || 0,
    month_profit: Number(record.month_profit) || 0,
  };
};

const buildWeeklyRevenueData = (rawWeeklyData, endDate) => {
  const rows = Array.isArray(rawWeeklyData) ? rawWeeklyData : [];
  const revenueByDate = {};

  rows.forEach((row) => {
    const key = row.order_date || row.date || row.sale_date;
    const rev =
      Number(row.revenue ?? row.total_revenue ?? row.day_revenue ?? 0) || 0;
    if (key) {
      revenueByDate[String(key).slice(0, 10)] = rev;
    }
  });

  const bars = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = addDays(endDate, -offset);
    const isoDate = formatAPIDate(d);
    const isSelected = offset === 0;
    const dayOnly = String(d.getDate()).padStart(2, '0');
    const dayName = WEEKDAY_SHORT[d.getDay()];

    bars.push({
      value: revenueByDate[isoDate] ?? 0,
      label: `${dayOnly}\n${dayName}`,
      dayName,
      dayOnly,
      fullDate: formatDisplayDate(d),
      frontColor: isSelected ? '#2563eb' : '#93c5fd',
    });
  }

  return bars;
};

export default function StatisticsScreen({ navigation }) {
  const dispatch = useDispatch();
  const loginData = useSelector(loggedInDetails);
  const userRecord = loginData && loginData.length > 0 ? loginData[0] : {};

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);

  // End date of the currently displayed 7-day window (defaults to selectedDate)
  const [weekEndDate, setWeekEndDate] = useState(new Date());

  const currentMonthValue = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState(
    MONTHS.find((m) => m.value === currentMonthValue) || MONTHS[0]
  );
  const [monthDropdownVisible, setMonthDropdownVisible] = useState(false);
  const [monthStats, setMonthStats] = useState(EMPTY_MONTH_STATS);

  const totalOrdersResponse = useSelector(selectTotalOrdersResponse);
  const totalOrdersData = useSelector(selectTotalOrdersData) || {};
  const totalRevenueProfitResponse = useSelector(selectTotalRevenueProfitResponse);
  const totalRevenueProfitData = useSelector(selectTotalRevenueProfitData) || {};
  const monthRevenueProfitResponse = useSelector(selectMonthRevenueProfitResponse);
  const monthRevenueProfitData = useSelector(selectMonthRevenueProfitData);
  const topTenProductSalesResponse = useSelector(selectTopTenProductSalesResponse);
  const topTenProductSalesData = useSelector(selectTopTenProductSalesData) || [];

  const fetchOneWeekSalesData = useSelector(selectOneWeekSalesOrderData);
  const fetchOneWeekSalesResponse = useSelector(selectOneWeekSalesOrderResponse);

  const getWeekPayload = (endDateObj) => {
    const startDateObj = addDays(endDateObj, -6);
    return {
      shopID: userRecord.ShopID,
      databaseName: userRecord.DatabaseName,
      startDate: formatAPIDate(startDateObj),
      endDate: formatAPIDate(endDateObj),
    };
  };

  useEffect(() => {
    const basePayload = {
      shopID: userRecord.ShopID,
      databaseName: userRecord.DatabaseName,
      date: formatAPIDate(selectedDate),
    };
    const monthPayload = {
      shopID: userRecord.ShopID,
      databaseName: userRecord.DatabaseName,
      month: selectedMonth.value,
    };
    dispatch(fetchTotalOrdersStart(basePayload));
    dispatch(fetchOneWeekSalesOrderStart(getWeekPayload(weekEndDate)));
    dispatch(fetchTotalRevenueProfitStart(basePayload));
    dispatch(fetchMonthRevenueProfitStart(monthPayload));
    dispatch(fetchTopTenProductSalesStart(basePayload));
  }, [dispatch, userRecord.ShopID]);

  useEffect(() => {
    if (totalOrdersResponse !== null) {
      dispatch(fetchTotalOrdersRespReset());
    }

    if (totalRevenueProfitResponse !== null) {
      dispatch(fetchTotalRevenueProfitRespReset());
    }

    if (monthRevenueProfitResponse !== null) {
      setMonthStats(normalizeMonthStats(monthRevenueProfitData));
      dispatch(fetchMonthRevenueProfitRespReset());
    }

    if (topTenProductSalesResponse !== null) {
      dispatch(fetchTopTenProductSalesRespReset());
    }

    if (fetchOneWeekSalesResponse !== null) {
      dispatch(fetchOneWeekSalesOrderRespReset());
    }
  }, [
    dispatch,
    totalOrdersResponse,
    totalRevenueProfitResponse,
    monthRevenueProfitResponse,
    topTenProductSalesResponse,
    fetchOneWeekSalesResponse,
  ]);

  const handleWeekStep = (direction) => {
    // direction: -1 for previous 7 days, +1 for next 7 days
    const todayStart = startOfDay(new Date());
    const nextEnd = addDays(weekEndDate, direction * 7);

    if (direction > 0 && startOfDay(nextEnd) > todayStart) {
      return;
    }

    const clampedEnd =
      startOfDay(nextEnd) > todayStart ? new Date() : nextEnd;

    setWeekEndDate(clampedEnd);
    dispatch(fetchOneWeekSalesOrderStart(getWeekPayload(clampedEnd)));
  };

  const handleDateChange = (event, pickedDate) => {
    if (Platform.OS === 'android') {
      setDatePickerVisible(false);
    }

    if (event?.type === 'dismissed' || !pickedDate) {
      return;
    }

    setSelectedDate(pickedDate);
    setWeekEndDate(pickedDate);

    const datePayload = {
      shopID: userRecord.ShopID,
      databaseName: userRecord.DatabaseName,
      date: formatAPIDate(pickedDate),
    };
    dispatch(fetchTotalRevenueProfitStart(datePayload));
    dispatch(fetchOneWeekSalesOrderStart(getWeekPayload(pickedDate)));
  };

  const handleSelectMonth = (monthItem) => {
    setSelectedMonth(monthItem);
    setMonthStats(EMPTY_MONTH_STATS);
    setMonthDropdownVisible(false);

    const getMonthOrderData = {
      shopID: userRecord.ShopID,
      month: monthItem.value,
      databaseName: userRecord.DatabaseName,
    };

    dispatch(fetchMonthRevenueProfitStart(getMonthOrderData));
  };

  const weeklyRevenueData = useMemo(
    () => buildWeeklyRevenueData(fetchOneWeekSalesData, weekEndDate),
    [fetchOneWeekSalesData, weekEndDate]
  );

  const weeklyRevenueTotal = useMemo(
    () => weeklyRevenueData.reduce((sum, item) => sum + (item.value || 0), 0),
    [weeklyRevenueData]
  );

  const maxBarValue = useMemo(() => {
    const highest = Math.max(...weeklyRevenueData.map((d) => d.value || 0), 100);
    return Math.ceil(highest * 1.25);
  }, [weeklyRevenueData]);

  const weekStartDate = useMemo(() => addDays(weekEndDate, -6), [weekEndDate]);

  const canGoNextWeek = useMemo(
    () => startOfDay(weekEndDate) < startOfDay(new Date()),
    [weekEndDate]
  );

  const isTodaySelected = isSameDay(selectedDate, new Date());

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {navigation && (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <FontAwesome name="arrow-left" size={20} color="#1e293b" />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Sales & Profit Statistics</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Row 1: Orders */}
        <Text style={styles.sectionLabel}>Orders Overview</Text>
        <View style={styles.row}>
          <StatCard
            title="Total Orders"
            value={totalOrdersData.total_orders ?? 0}
            icon="shopping-bag"
            iconColor="#2563eb"
            bgTint="#eff6ff"
          />
          <StatCard
            title="Today Orders"
            value={totalOrdersData.today_orders ?? 0}
            icon="calendar-check-o"
            iconColor="#0284c7"
            bgTint="#f0f9ff"
          />
        </View>

        {/* 1-Week Revenue Bar Chart with Prev / Next Week Arrows */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { marginBottom: 0, marginTop: 0 }]}>
            1-Week Revenue
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#2563eb' }}>
              {formatINR(weeklyRevenueTotal)}
            </Text>

            <TouchableOpacity
              onPress={() => handleWeekStep(-1)}
              activeOpacity={0.7}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderRadius: 6,
                backgroundColor: '#eff6ff',
                borderWidth: 1,
                borderColor: '#dbeafe',
              }}
            >
              <FontAwesome name="chevron-left" size={11} color="#2563eb" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleWeekStep(1)}
              disabled={!canGoNextWeek}
              activeOpacity={0.7}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderRadius: 6,
                backgroundColor: canGoNextWeek ? '#eff6ff' : '#f1f5f9',
                borderWidth: 1,
                borderColor: canGoNextWeek ? '#dbeafe' : '#e2e8f0',
                opacity: canGoNextWeek ? 1 : 0.45,
              }}
            >
              <FontAwesome
                name="chevron-right"
                size={11}
                color={canGoNextWeek ? '#2563eb' : '#94a3b8'}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View
          style={[
            styles.listCard,
            { paddingVertical: 12, paddingHorizontal: 10, marginTop: 8 },
          ]}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: '600',
              color: '#64748b',
              marginBottom: 4,
              paddingHorizontal: 2,
            }}
          >
            {formatShortDayMonth(weekStartDate)} – {formatShortDayMonth(weekEndDate)}
          </Text>

          <WeeklyRevenueBarChart
            data={weeklyRevenueData}
            maxBarValue={maxBarValue}
          />
        </View>

        {/* Row 2: Overall Revenue & Profit */}
        <Text style={styles.sectionLabel}>Overall Performance</Text>
        <View style={styles.row}>
          <StatCard
            title="Total Revenue"
            value={formatINR(totalRevenueProfitData.total_revenue)}
            icon="line-chart"
            iconColor="#7c3aed"
            bgTint="#f5f3ff"
          />
          <StatCard
            title="Total Profit"
            value={formatINR(totalRevenueProfitData.total_profit)}
            icon="bar-chart"
            iconColor="#16a34a"
            bgTint="#f0fdf4"
          />
        </View>

        {/* Row 3: Today / Selected Date Revenue & Profit */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { marginBottom: 0, marginTop: 0 }]}>
            {isTodaySelected ? "Today's Performance" : 'Date Performance'}
          </Text>

          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setDatePickerVisible(true)}
            activeOpacity={0.7}
          >
            <FontAwesome name="calendar" size={13} color="#d97706" />
            <Text style={styles.dropdownTriggerText}>
              {formatDisplayDate(selectedDate)}
            </Text>
            <FontAwesome name="chevron-down" size={11} color="#475569" />
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <StatCard
            title={isTodaySelected ? 'Today Revenue' : 'Day Revenue'}
            value={formatINR(totalRevenueProfitData.today_revenue)}
            icon="rupee"
            iconColor="#d97706"
            bgTint="#fffbeb"
          />
          <StatCard
            title={isTodaySelected ? 'Today Profit' : 'Day Profit'}
            value={formatINR(totalRevenueProfitData.today_profit)}
            icon="area-chart"
            iconColor="#059669"
            bgTint="#ecfdf5"
          />
        </View>

        {/* Row 4: Month Revenue & Profit with Month Dropdown */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { marginBottom: 0, marginTop: 0 }]}>
            Month's Performance
          </Text>

          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setMonthDropdownVisible(true)}
            activeOpacity={0.7}
          >
            <FontAwesome name="calendar" size={13} color="#4f46e5" />
            <Text style={styles.dropdownTriggerText}>{selectedMonth.label}</Text>
            <FontAwesome name="chevron-down" size={11} color="#475569" />
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <StatCard
            title={`${selectedMonth.short} Revenue`}
            value={formatINR(monthStats.month_revenue)}
            icon="calendar"
            iconColor="#4f46e5"
            bgTint="#eef2ff"
          />
          <StatCard
            title={`${selectedMonth.short} Profit`}
            value={formatINR(monthStats.month_profit)}
            icon="money"
            iconColor="#0d9488"
            bgTint="#f0fdfa"
          />
        </View>

        {Array.isArray(topTenProductSalesData) &&
          topTenProductSalesData.length > 0 && (
            <View style={styles.listCard}>
              <View style={styles.listHeader}>
                <FontAwesome name="fire" size={18} color="#ea580c" />
                <Text style={styles.listTitle}>
                  Top 10 Fast-Moving / Sold Out Today
                </Text>
              </View>

              {topTenProductSalesData.map((item, index) => {
                const isTopThree = index < 3;
                return (
                  <View
                    key={item.id ?? index}
                    style={[
                      styles.productRow,
                      index === topTenProductSalesData.length - 1 &&
                        styles.noBorder,
                    ]}
                  >
                    <View
                      style={[
                        styles.rankBadge,
                        isTopThree ? styles.rankTop : styles.rankNormal,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankText,
                          isTopThree
                            ? styles.rankTextTop
                            : styles.rankTextNormal,
                        ]}
                      >
                        #{index + 1}
                      </Text>
                    </View>

                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={1}>
                        {item.productName}
                      </Text>
                    </View>

                    <View style={styles.qtyBadge}>
                      <Text style={styles.qtyText}>
                        {item.total_quantity_sold} sold
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
      </ScrollView>

      {/* Native Calendar Date Picker (Android) */}
      {datePickerVisible && Platform.OS === 'android' && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="calendar"
          maximumDate={new Date()}
          onChange={handleDateChange}
        />
      )}

      {/* Calendar Modal Wrapper (iOS) */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={datePickerVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setDatePickerVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setDatePickerVisible(false)}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Date</Text>
                <TouchableOpacity onPress={() => setDatePickerVisible(false)}>
                  <Text style={{ color: '#4f46e5', fontWeight: '600' }}>
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="inline"
                maximumDate={new Date()}
                onChange={handleDateChange}
              />
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Month Picker Modal */}
      <Modal
        visible={monthDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMonthDropdownVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Month</Text>
              <TouchableOpacity onPress={() => setMonthDropdownVisible(false)}>
                <FontAwesome name="times" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={MONTHS}
              keyExtractor={(item) => String(item.value)}
              renderItem={({ item }) => {
                const isSelected = item.value === selectedMonth.value;
                return (
                  <TouchableOpacity
                    style={[
                      styles.monthOption,
                      isSelected && styles.monthOptionSelected,
                    ]}
                    onPress={() => handleSelectMonth(item)}
                  >
                    <Text
                      style={[
                        styles.monthOptionText,
                        isSelected && styles.monthOptionTextSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {isSelected && (
                      <FontAwesome name="check" size={14} color="#4f46e5" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

function WeeklyRevenueBarChart({ data, maxBarValue }) {
  const CHART_HEIGHT = 140;

  return (
    <View style={{ paddingTop: 8, paddingBottom: 2 }}>
      <View
        style={{
          height: CHART_HEIGHT + 22,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: '#cbd5e1',
          paddingHorizontal: 2,
          paddingBottom: 6,
        }}
      >
        {data.map((item, idx) => {
          const ratio =
            maxBarValue > 0 ? Math.min(item.value / maxBarValue, 1) : 0;
          const barHeight = Math.max(
            Math.round(ratio * CHART_HEIGHT),
            item.value > 0 ? 6 : 2
          );
          const isSelected = idx === data.length - 1;

          return (
            <View
              key={item.fullDate || idx}
              style={{ alignItems: 'center', flex: 1 }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 9,
                  fontWeight: isSelected ? '700' : '600',
                  color: isSelected ? '#1d4ed8' : '#475569',
                  marginBottom: 4,
                }}
              >
                {formatCompactINR(item.value)}
              </Text>
              <View
                style={{
                  width: 22,
                  height: barHeight,
                  backgroundColor: isSelected ? '#2563eb' : '#93c5fd',
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                }}
              />
            </View>
          );
        })}
      </View>

      {/* X-Axis Date & Day Name Labels */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 2,
          marginTop: 6,
        }}
      >
        {data.map((item, idx) => {
          const isSelected = idx === data.length - 1;
          return (
            <View
              key={item.fullDate || idx}
              style={{ alignItems: 'center', flex: 1 }}
            >
              <Text
                style={{
                  fontSize: 11,
                  lineHeight: 14,
                  fontWeight: isSelected ? '700' : '600',
                  color: isSelected ? '#1d4ed8' : '#334155',
                }}
              >
                {item.dayOnly}
              </Text>
              <Text
                style={{
                  fontSize: 10,
                  lineHeight: 13,
                  fontWeight: isSelected ? '700' : '500',
                  color: isSelected ? '#2563eb' : '#64748b',
                }}
              >
                {item.dayName}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function StatCard({ title, value, icon, iconColor, bgTint }) {
  return (
    <View style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: bgTint }]}>
        <FontAwesome name={icon} size={18} color={iconColor} />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardValue}>{value}</Text>
    </View>
  );
}
