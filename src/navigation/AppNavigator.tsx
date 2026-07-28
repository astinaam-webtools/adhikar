import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BookOpen, AlertTriangle, FileText, Users, HelpCircle, Settings, MessageCircle } from 'lucide-react-native';

import { LegalCorpusScreen } from '../screens/LegalCorpusScreen';
import { AssistantScreen } from '../screens/AssistantScreen';
import { EmergencySOSScreen } from '../screens/EmergencySOSScreen';
import { IncidentLoggerScreen } from '../screens/IncidentLoggerScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { FAQScreen } from '../screens/FAQScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { LawDetailScreen } from '../screens/LawDetailScreen';
import { RootTabParamList, RootStackParamList } from '../types';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function TabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="EmergencySOS"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.surfaceBorder,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="LegalCorpus"
        component={LegalCorpusScreen}
        options={{
          tabBarLabel: 'আইন',
          tabBarIcon: ({ color, size }) => (
            <BookOpen size={size || 20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Assistant"
        component={AssistantScreen}
        options={{
          tabBarLabel: 'সহায়ক',
          tabBarIcon: ({ color, size }) => (
            <MessageCircle size={size || 20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="FAQ"
        component={FAQScreen}
        options={{
          tabBarLabel: 'প্রশ্নোত্তর',
          tabBarIcon: ({ color, size }) => (
            <HelpCircle size={size || 20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="EmergencySOS"
        component={EmergencySOSScreen}
        options={{
          tabBarLabel: 'এসওএস',
          tabBarActiveTintColor: colors.danger,
          tabBarIcon: ({ color, size }) => (
            <AlertTriangle size={size || 22} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="IncidentLogger"
        component={IncidentLoggerScreen}
        options={{
          tabBarLabel: 'লগ',
          tabBarIcon: ({ color, size }) => (
            <FileText size={size || 20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{
          tabBarLabel: 'পরিচিতি',
          tabBarIcon: ({ color, size }) => (
            <Users size={size || 20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'সেটিংস',
          tabBarIcon: ({ color, size }) => (
            <Settings size={size || 20} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={TabNavigator} />
        <Stack.Screen name="LawDetail" component={LawDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
