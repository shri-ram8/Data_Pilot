"""
Extensions — initialized here, imported everywhere.
Avoids circular imports between app.py and models.py.
"""

from flask_sqlalchemy  import SQLAlchemy
from flask_bcrypt      import Bcrypt
from flask_jwt_extended import JWTManager

db      = SQLAlchemy()
bcrypt  = Bcrypt()
jwt     = JWTManager()
