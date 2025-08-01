import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SettingsScreen, PerformanceScreen, ModelDownloadScreen } from '../screens';
import EnhancedMainScreen from '../screens/EnhancedMainScreen';

const Tab = createBottomTabNavigator();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false, // Hide header since we have StickyMenuBar
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: '#8E8E93',
        }}
      >
        <Tab.Screen 
          name="Home" 
          component={EnhancedMainScreen}
          options={{
            title: 'AI Assistant',
            tabBarLabel: 'Home',
            tabBarIcon: () => '🏠',
          }}
        />
        <Tab.Screen 
          name="Models" 
          component={ModelDownloadScreen}
          options={{
            title: 'Models',
            tabBarLabel: 'Models',
            tabBarIcon: () => '🤖',
            headerShown: true,
          }}
        />
        <Tab.Screen 
          name="Performance" 
          component={PerformanceScreen}
          options={{
            title: 'Performance',
            tabBarLabel: 'Performance',
            tabBarIcon: () => '📊',
            headerShown: true,
          }}
        />
        <Tab.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{
            title: 'Settings',
            tabBarLabel: 'Settings',
            tabBarIcon: () => '⚙️',
            headerShown: true,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};