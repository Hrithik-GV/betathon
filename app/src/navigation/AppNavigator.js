import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Activity, BookOpen, Box, SlidersHorizontal } from 'lucide-react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HabitsScreen } from '../screens/HabitsScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { RecommendationsScreen } from '../screens/RecommendationsScreen';
import { COLORS, FONTS } from '../theme/tokens';

const Tab = createBottomTabNavigator();

function TabIcon({ Icon, color, focused }) {
  return (
    <View style={styles.iconWrap}>
      {focused ? <View style={styles.activeRule} /> : null}
      <Icon size={17} color={color} strokeWidth={focused ? 2 : 1.6} />
    </View>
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
            tabBarLabel: ({ color, focused }) => (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
              >
                Dashboard
              </Text>
            ),
          }}
        />

        <Tab.Screen
          name="Habits"
          component={HabitsScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={SlidersHorizontal} color={color} focused={focused} />
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
              >
                Habits
              </Text>
            ),
          }}
        />

        <Tab.Screen
          name="Insights"
          component={InsightsScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Activity} color={color} focused={focused} />
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
              >
                Insights
              </Text>
            ),
          }}
        />

        <Tab.Screen
          name="Recommendations"
          component={RecommendationsScreen}
          options={{
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={BookOpen} color={color} focused={focused} />
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}
              >
                Recommendations
              </Text>
            ),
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
    height: Platform.OS === 'ios' ? 82 : 62,
    paddingBottom: Platform.OS === 'ios' ? 22 : 8,
    paddingTop: 0,
  },
  tabItem: {
    paddingTop: 4,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 4,
  },
  activeRule: {
    position: 'absolute',
    top: -4,
    width: 28,
    height: 2,
    backgroundColor: COLORS.forest,
  },
  tabLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    letterSpacing: 0.3,
    paddingHorizontal: 2,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansSemiBold,
  },
});
