package com.military.management.service.impl;

import com.military.management.dto.auth.AuthResponse;
import com.military.management.dto.auth.LoginRequest;
import com.military.management.dto.auth.UserResponse;
import com.military.management.exception.ResourceNotFoundException;
import com.military.management.security.JwtProperties;
import com.military.management.security.JwtTokenService;
import com.military.management.security.TokenBlacklistService;
import com.military.management.security.UserAccount;
import com.military.management.security.UserAccountRepository;
import com.military.management.service.AuthService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserAccountRepository users;
    private final JwtTokenService tokens;
    private final TokenBlacklistService blacklist;
    private final JwtProperties properties;

    public AuthServiceImpl(AuthenticationManager authenticationManager,
                           UserAccountRepository users,
                           JwtTokenService tokens,
                           TokenBlacklistService blacklist,
                           JwtProperties properties) {
        this.authenticationManager = authenticationManager;
        this.users = users;
        this.tokens = tokens;
        this.blacklist = blacklist;
        this.properties = properties;
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        // Délègue la vérification du mot de passe à Spring Security (BCrypt).
        // En cas d'échec, AuthenticationException remonte et le handler global
        // la traduit en HTTP 401.
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        request.username().trim(),
                        request.password()
                )
        );

        UserAccount account = users.findByUsername(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", authentication.getName()));

        JwtTokenService.IssuedToken token = tokens.issue(account);
        return new AuthResponse(
                token.value(),
                "Bearer",
                properties.accessTokenTtl().toSeconds(),
                token.expiresAt(),
                UserResponse.from(account)
        );
    }

    @Override
    public void logout(String tokenId, Instant expiresAt) {
        // Le JWT reste techniquement valide, mais on le blackliste jusqu'à expiration.
        blacklist.revoke(tokenId, expiresAt);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse currentUser(String username) {
        UserAccount account = users.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", username));
        return UserResponse.from(account);
    }
}
