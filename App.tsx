import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library";
import { captureRef } from "react-native-view-shot";

interface WeatherInfo {
  temperature: number;
  weatherLabel: string;
}

const WATERMARK_TEXT = "Developed by Daniel Setiawan";

function mapWeatherCode(code: number): string {
  if (code === 0) return "Cerah";
  if ([1, 2].includes(code)) return "Cerah Berawan";
  if (code === 3) return "Berawan";
  if ([45, 48].includes(code)) return "Berkabut";
  if ([51, 53, 55, 56, 57].includes(code)) return "Gerimis";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Hujan";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Salju";
  if ([95, 96, 99].includes(code)) return "Badai Petir";
  return "Tidak Diketahui";
}

function formatDateTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function CameraTimestampScreen() {
  const cameraRef = useRef<CameraView | null>(null);
  const stampedPhotoRef = useRef<React.ComponentRef<typeof View>>(null);

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions(
    {
      writeOnly: true,
      granularPermissions: ["photo"],
    }
  );

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState<Date>(new Date());
  const [locationText, setLocationText] = useState<string>(
    "Mengambil lokasi..."
  );
  const [coordsText, setCoordsText] = useState<string>("");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loadingMeta, setLoadingMeta] = useState<boolean>(true);
  const [takingPhoto, setTakingPhoto] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [facing, setFacing] = useState<"back" | "front">("back");

  const fetchLocationAndWeather = useCallback(async () => {
    setLoadingMeta(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationText("Izin lokasi ditolak");
        setLoadingMeta(false);
        return;
      }

      let pos = await Location.getLastKnownPositionAsync();
      try {
        pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      } catch {
        if (!pos) {
          throw new Error("Lokasi tidak tersedia");
        }
      }

      const { latitude, longitude } = pos.coords;
      setCoordsText(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);

      // Reverse geocoding untuk nama kota/kecamatan/jalan
      try {
        const places = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (places.length > 0) {
          const p = places[0];
          const parts = [p.street, p.district || p.subregion, p.city || p.region]
            .filter(Boolean)
            .slice(0, 3);
          setLocationText(parts.join(", ") || "Lokasi Terdeteksi");
        } else {
          setLocationText("Lokasi Terdeteksi");
        }
      } catch (geoErr) {
        console.warn("Reverse geocode gagal:", geoErr);
        setLocationText("Lokasi Terdeteksi");
      }

      // Fetch cuaca & temperatur dari Open-Meteo (tanpa API key)
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;
        const res = await fetch(url);
        const data = await res.json();

        if (data?.current) {
          setWeather({
            temperature: Math.round(data.current.temperature_2m),
            weatherLabel: mapWeatherCode(data.current.weather_code),
          });
        }
      } catch (weatherErr) {
        console.warn("Gagal mengambil cuaca:", weatherErr);
      }
    } catch (err) {
      console.error(err);
      setLocationText("Gagal memuat lokasi/cuaca");
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    fetchLocationAndWeather();
  }, [fetchLocationAndWeather]);

  useEffect(() => {
    if (photoUri) return;
    const timer = setInterval(() => {
      setCapturedAt(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [photoUri]);

  const handleTakePhoto = async () => {
    if (!cameraRef.current || takingPhoto) return;
    try {
      setTakingPhoto(true);
      setCapturedAt(new Date());

      // Refresh lokasi & cuaca tanpa membuat tombol shutter hang terlalu lama
      const metaRefresh = fetchLocationAndWeather();
      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.9,
        skipProcessing: false,
      });

      await Promise.race([
        metaRefresh,
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);

      if (picture?.uri) {
        setPhotoUri(picture.uri);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal mengambil foto.");
    } finally {
      setTakingPhoto(false);
    }
  };

  const handleSaveStampedPhoto = async () => {
    if (!stampedPhotoRef.current || saving) return;
    try {
      setSaving(true);
      if (!mediaPermission?.granted) {
        const res = await requestMediaPermission();
        if (!res.granted) {
          Alert.alert(
            "Izin Diperlukan",
            "Izinkan akses galeri untuk menyimpan foto."
          );
          setSaving(false);
          return;
        }
      }

      const uri = await captureRef(stampedPhotoRef, {
        format: "jpg",
        quality: 0.92,
        result: "tmpfile",
      });

      const fileUri = uri.startsWith("file://") ? uri : `file://${uri}`;
      await MediaLibrary.Asset.create(fileUri);

      Alert.alert(
        "Berhasil",
        "Foto beserta jam, lokasi, dan cuaca tersimpan ke galeri."
      );
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal menyimpan foto.");
    } finally {
      setSaving(false);
    }
  };

  if (!cameraPermission) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  }

  if (!cameraPermission.granted) {
    return (
      <View style={styles.center}>
        <StatusBar style="light" />
        <Text style={styles.permTitle}>Camera Timestamp</Text>
        <Text style={styles.permText}>
          Aplikasi membutuhkan izin kamera untuk mengambil foto beserta stempel
          waktu, lokasi, dan cuaca.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={requestCameraPermission}>
          <Text style={styles.btnText}>Berikan Izin Kamera</Text>
        </TouchableOpacity>
        <Text style={styles.footerWatermark}>{WATERMARK_TEXT}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {!photoUri ? (
        <View style={styles.cameraWrapper}>
          <View style={styles.cameraStage}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={facing}
            />

            {/* Overlay Preview Metadata di atas kamera */}
            <View style={styles.cameraOverlay} pointerEvents="box-none">
              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={() =>
                    setFacing((prev) => (prev === "back" ? "front" : "back"))
                  }
                >
                  <Text style={styles.smallBtnText}>Ganti Kamera</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={fetchLocationAndWeather}
                >
                  <Text style={styles.smallBtnText}>
                    {loadingMeta ? "Memuat..." : "Refresh Info"}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.stampCard}>
                <Text style={styles.stampTime}>
                  🕒 {formatDateTime(capturedAt)}
                </Text>
                <Text style={styles.stampLocation}>📍 {locationText}</Text>
                {!!coordsText && (
                  <Text style={styles.stampCoords}>🌐 {coordsText}</Text>
                )}
                <Text style={styles.stampWeather}>
                  {loadingMeta && !weather
                    ? "🌡️ Memuat cuaca..."
                    : weather
                      ? `🌡️ ${weather.temperature}°C • ☁️ ${weather.weatherLabel}`
                      : "🌡️ Cuaca tidak tersedia"}
                </Text>
                <View style={styles.wmDivider} />
                <Text style={styles.stampWatermark}>{WATERMARK_TEXT}</Text>
              </View>
            </View>
          </View>

          <View style={styles.controls}>
            <TouchableOpacity
              style={[
                styles.captureBtn,
                takingPhoto && styles.captureBtnDisabled,
              ]}
              onPress={handleTakePhoto}
              disabled={takingPhoto}
            >
              {takingPhoto ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <View style={styles.captureInner} />
              )}
            </TouchableOpacity>
            <Text style={styles.bottomWatermark}>{WATERMARK_TEXT}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          {/* Pembungkus sudut melengkung hanya untuk tampilan preview */}
          <View style={styles.previewRoundedWrapper}>
            {/* Area yang akan di-capture menjadi foto ber-watermark (full-bleed tanpa bingkai) */}
            <View
              ref={stampedPhotoRef}
              collapsable={false}
              style={styles.stampedFrame}
            >
              <Image
                source={{ uri: photoUri }}
                style={styles.previewImage}
                resizeMode="cover"
              />

              <View style={styles.previewStampOverlay}>
                <View style={styles.stampCard}>
                  <Text style={styles.stampTime}>
                    🕒 {formatDateTime(capturedAt)}
                  </Text>
                  <Text style={styles.stampLocation}>📍 {locationText}</Text>
                  {!!coordsText && (
                    <Text style={styles.stampCoords}>🌐 {coordsText}</Text>
                  )}
                  <Text style={styles.stampWeather}>
                    {weather
                      ? `🌡️ ${weather.temperature}°C • ☁️ ${weather.weatherLabel}`
                      : "🌡️ Cuaca tidak tersedia"}
                  </Text>
                  <View style={styles.wmDivider} />
                  <Text style={styles.stampWatermark}>{WATERMARK_TEXT}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.retakeBtn]}
              onPress={() => setPhotoUri(null)}
              disabled={saving}
            >
              <Text style={styles.btnText}>Ulangi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.saveBtn]}
              onPress={handleSaveStampedPhoto}
              disabled={saving}
            >
              <Text style={styles.btnText}>
                {saving ? "Menyimpan..." : "Simpan ke Galeri"}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.previewFooterWatermark}>{WATERMARK_TEXT}</Text>
        </View>
      )}
    </View>
  );
}

export default function App() {
  return <CameraTimestampScreen />;
}

const TOP_INSET =
  Platform.OS === "android" ? (RNStatusBar.currentHeight ?? 28) : 44;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    paddingTop: TOP_INSET,
    paddingBottom: Platform.OS === "android" ? 20 : 28,
  },
  center: {
    flex: 1,
    backgroundColor: "#0f172a",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  permTitle: {
    color: "#38bdf8",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
  },
  permText: {
    color: "#e2e8f0",
    fontSize: 15,
    marginBottom: 20,
    textAlign: "center",
    lineHeight: 22,
  },
  cameraWrapper: { flex: 1 },
  cameraStage: { flex: 1, position: "relative", overflow: "hidden" },
  cameraOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "space-between",
    padding: 16,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  smallBtn: {
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.28)",
  },
  smallBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  stampCard: {
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#38bdf8",
    gap: 4,
  },
  stampTime: { color: "#f8fafc", fontSize: 14, fontWeight: "700" },
  stampLocation: { color: "#e2e8f0", fontSize: 13 },
  stampCoords: { color: "#94a3b8", fontSize: 11 },
  stampWeather: { color: "#7dd3fc", fontSize: 13, fontWeight: "600" },
  wmDivider: {
    height: 1,
    backgroundColor: "rgba(148, 163, 184, 0.3)",
    marginTop: 4,
    marginBottom: 2,
  },
  stampWatermark: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.4,
    textAlign: "right",
  },
  controls: {
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  captureBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtnDisabled: {
    opacity: 0.55,
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#fff",
  },
  bottomWatermark: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "500",
  },
  footerWatermark: {
    position: "absolute",
    bottom: 24,
    color: "#64748b",
    fontSize: 12,
    fontWeight: "500",
  },
  previewContainer: {
    flex: 1,
    justifyContent: "space-between",
    padding: 12,
  },
  previewRoundedWrapper: {
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
  },
  stampedFrame: {
    flex: 1,
    position: "relative",
    backgroundColor: "#000",
  },
  previewImage: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  previewStampOverlay: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 12,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  retakeBtn: { backgroundColor: "#334155" },
  saveBtn: { backgroundColor: "#0284c7" },
  previewFooterWatermark: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 8,
  },
  btn: {
    backgroundColor: "#0284c7",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
