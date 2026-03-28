import { useRouter, Stack } from "expo-router";
import { StyleSheet, View, Text, TouchableOpacity } from "react-native";
import React from "react";
import { Colors } from "@/constants/colors";
import { Home } from "lucide-react-native";

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <>
      <Stack.Screen options={{ title: "Oops!", headerShown: true }} />
      <View style={styles.container}>
        <Text style={styles.emoji}>🎲</Text>
        <Text style={styles.title}>Room Not Found</Text>
        <Text style={styles.description}>
          This room doesn&apos;t exist or has ended.
        </Text>

        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => router.replace("/")}
        >
          <Home size={20} color={Colors.textPrimary} />
          <Text style={styles.linkText}>Go Home</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: Colors.background,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 32,
  },
  linkButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 16,
  },
  linkText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.textPrimary,
  },
});
