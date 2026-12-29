import secrets


def generate_verification_code(length: int = 8) -> str:
    # Generate a random zero-padded numeric verification code of the specified length
    return f"{secrets.randbelow(10**length):0{length}d}"


def generate_activation_token() -> str:
    return secrets.token_urlsafe(32)
