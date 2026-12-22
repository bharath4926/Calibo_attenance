package com.calibo.attendance_system.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Component
public class JwtUtil {

    @Value("${app.jwt.secret:CaliboAttendanceSystemSuperSecretKey2026ForHS256Signing}")
    private String secret;

    public String generateToken(String email, String role) {
        long exp = System.currentTimeMillis() + 86400000L; // 24 hours
        String payload = email + "|" + role + "|" + exp;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public String[] validateAndExtract(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) return null;
            if (!sign(parts[0]).equals(parts[1])) return null;

            String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] claims = decoded.split("\\|");
            if (claims.length != 3) return null;
            if (Long.parseLong(claims[2]) < System.currentTimeMillis()) return null;

            return new String[]{claims[0], claims[1]};
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new RuntimeException("JWT signing failed", e);
        }
    }
}