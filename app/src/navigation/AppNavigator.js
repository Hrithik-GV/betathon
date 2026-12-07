import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import {
  Activity,
  ArrowRightLeft,
  Box,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HabitsScreen } from '../screens/HabitsScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { MethodologyScreen } from '../screens/MethodologyScreen';
import { NutritionScreen } from '../screens/NutritionScreen';
import { RecommendationsScreen } from '../screens/RecommendationsScreen';
import { WhatIfScreen } from '../screens/WhatIfScreen';
import { COLORS, FONTS } from '../theme/tokens';

const Tab = createBottomTabNavigator();

function TabIcon({ Icon, color, focused }) {
  return (
    <View style={styles.iconWrap}>
      {focused ? <View style={styles.activeRule} /> : null}
      <Icon size={18} color={color} strokeWidth={focused ? 2 : 1.6} />
    </View>
  );
}

function renderTabLabel(title) {
  return ({ color, focused }) => (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
    >
      {title}
    </Text>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: COLORS.ink,
          tabBarInactiveTintColor: COLORS.inkFaint,
          tabBarItemStyle: styles.tabItem,
          sceneStyle: { backgroundColor: COLORS.ivory },
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Box} color={color} focused={focused} />
            ),
            tabBarLabel: renderTabLabel('Studio'),
          }}
        />

        <Tab.Screen
          name="WhatIf"
          component={WhatIfScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={ArrowRightLeft} color={color} focused={focused} />
            ),
            tabBarLabel: renderTabLabel('What-If'),
          }}
        />

        <Tab.Screen
          name="Nutrition"
          component={NutritionScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Utensils} color={color} focused={focused} />
            ),
            tabBarLabel: renderTabLabel('Nutrition'),
          }}
        />

        <Tab.Screen
          name="Habits"
          component={HabitsScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={SlidersHorizontal} color={color} focused={focused} />
            ),
            tabBarLabel: renderTabLabel('Habits'),
          }}
        />

        <Tab.Screen
          name="Insights"
          component={InsightsScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Activity} color={color} focused={focused} />
            ),
            tabBarLabel: renderTabLabel('Insights'),
          }}
        />

        {/* Secondary editorial routes navigable from Studio cards & quick-links */}
        <Tab.Screen
          name="Recommendations"
          component={RecommendationsScreen}
          options={{
            tabBarItemStyle: { display: 'none' },
          }}
        />

        <Tab.Screen
          name="Methodology"
          component={MethodologyScreen}
          options={{
            tabBarItemStyle: { display: 'none' },
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.ivory,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
    elevation: 0,
    shadowOpacity: 0,
    height: Platform.OS === 'ios' ? 84 : 66,
    paddingBottom: Platform.OS === 'ios' ? 22 : 10,
    paddingTop: 0,
  },
  tabItem: {
    paddingTop: 5,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 4,
  },
  activeRule: {
    position: 'absolute',
    top: -5,
    width: 28,
    height: 2.5,
    backgroundColor: COLORS.forest,
  },
  tabLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    letterSpacing: 0.2,
    marginTop: 2,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.ink,
  },
});
