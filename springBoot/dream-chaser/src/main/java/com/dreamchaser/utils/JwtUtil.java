
package com.dreamchaser.utils;

import com.dreamchaser.service.UserService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtUtil {

    // 从 application.properties 读取 JWT 密钥
    @Value("${jwt.secret}")
    private String secret;

    // 从配置文件读取 Token 有效时间
    @Value("${jwt.expiration}")
    private long expiration;

    // 根据密钥生成签名密钥对象
    private SecretKey getSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secret);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    // 根据用户 ID 和用户名生成 Token
    public String generateToken(Long userId, String username) {

        Date now = new Date();

        Date expireDate = new Date(
                now.getTime() + expiration
        );

        return Jwts.builder()
                .subject(username)
                .claim("userId", userId)
                .issuedAt(now)
                .expiration(expireDate)
                .signWith(getSigningKey())
                .compact();
    }


    // 解析 Token，获取其中的用户信息
    public String getUsernameFromToken(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    // 从 Token 中获取用户 ID
    public Long getUserIdFromToken(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .get("userId", Long.class);
    }

    // 验证 Token 是否有效
    public boolean validateToken(String token) {

        try {
            Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token);

            return true;

        } catch (Exception e) {
            return false;
        }
    }
}
